package com.hazplan.spaces.config;

import com.hazplan.spaces.repository.UserRepository;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private static final String[] CATALOGO_PUBLICO = {
        "/api/spaces", "/api/spaces/*", "/api/spaces/*/images", "/api/spaces/*/images/*",
        "/api/spaces/*/availability", "/api/spaces/*/policies",
        "/api/categories", "/api/categories/*", "/api/categories/*/image",
        "/api/features", "/api/features/*"
    };

    @Bean
    SecurityFilterChain cadenaDeSeguridad(HttpSecurity http, SecurityContextRepository contextos,
                                         CsrfTokenRepository tokensCsrf, UserRepository usuarios) throws Exception {
        return http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.csrfTokenRepository(tokensCsrf))
                .securityContext(contexto -> contexto.securityContextRepository(contextos))
                .sessionManagement(sesiones -> sesiones.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .requestCache(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(reglas -> reglas
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/csrf").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()
                        .requestMatchers("/api/favorites", "/api/favorites/**").authenticated()
                        .requestMatchers("/api/reservations", "/api/reservations/**").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/spaces/*/reviews/eligibility").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/spaces/*/reviews").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/spaces/*/reviews", "/api/spaces/reviews/summary").permitAll()
                        .requestMatchers(HttpMethod.GET, CATALOGO_PUBLICO).permitAll()
                        .requestMatchers(HttpMethod.HEAD, CATALOGO_PUBLICO).permitAll()
                        .requestMatchers("/api/spaces", "/api/spaces/**", "/api/users", "/api/users/**",
                                "/api/categories", "/api/categories/*", "/api/features", "/api/features/*")
                        .access((autenticacion, solicitud) -> {
                            var identidad = autenticacion.get();
                            return new AuthorizationDecision(identidad != null && identidad.isAuthenticated()
                                    && !(identidad instanceof AnonymousAuthenticationToken)
                                    && usuarios.existsByEmailAndRole(identidad.getName(), "ADMIN"));
                        })
                        .anyRequest().denyAll())
                .exceptionHandling(errores -> errores
                        .authenticationEntryPoint((solicitud, respuesta, error) -> responderErrorDeAcceso(
                                solicitud, respuesta, HttpStatus.UNAUTHORIZED, "Inicia sesión para continuar."))
                        .accessDeniedHandler((solicitud, respuesta, error) -> responderErrorDeAcceso(
                                solicitud, respuesta, HttpStatus.FORBIDDEN, error instanceof CsrfException
                                        ? "El token CSRF es obligatorio y debe ser válido."
                                        : "Solo un administrador puede realizar esta operación.")))
                .logout(cierre -> cierre.logoutUrl("/api/auth/logout")
                        .deleteCookies("JSESSIONID")
                        .logoutSuccessHandler((solicitud, respuesta, autenticacion) -> respuesta.setStatus(HttpServletResponse.SC_OK)))
                .build();
    }

    private void responderErrorDeAcceso(HttpServletRequest solicitud, HttpServletResponse respuesta,
                                       HttpStatus estado, String mensaje) throws IOException {
        respuesta.setStatus(estado.value());
        String ruta = solicitud.getServletPath();
        if (ruta.equals("/api/reservations") || ruta.startsWith("/api/reservations/")
                || ruta.startsWith("/api/categories/")
                || ruta.startsWith("/api/spaces/") && ruta.contains("/reviews")
                || ruta.equals("/api/features") || ruta.startsWith("/api/features/")
                || ruta.equals("/api/favorites") || ruta.startsWith("/api/favorites/")) {
            respuesta.setContentType(MediaType.APPLICATION_JSON_VALUE);
            respuesta.setCharacterEncoding(StandardCharsets.UTF_8.name());
            respuesta.getWriter().write("{\"mensaje\":\"" + mensaje + "\"}");
        }
    }

    @Bean
    PasswordEncoder codificadorContrasenas() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService usuariosParaAutenticacion(UserRepository repositorio) {
        return correo -> repositorio.findByEmail(correo)
                .map(usuario -> User.withUsername(usuario.getEmail())
                        .password(usuario.getPassword())
                        .roles(usuario.getRole())
                        .build())
                .orElseThrow(() -> new UsernameNotFoundException("Credenciales incorrectas."));
    }

    @Bean
    AuthenticationManager gestorAutenticacion(UserDetailsService usuarios, PasswordEncoder codificador) {
        var proveedor = new DaoAuthenticationProvider(usuarios);
        proveedor.setPasswordEncoder(codificador);
        return new ProviderManager(proveedor);
    }

    @Bean
    SecurityContextRepository contextosDeSesion() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    CsrfTokenRepository tokensCsrf() {
        return new HttpSessionCsrfTokenRepository();
    }

    @Bean
    SessionAuthenticationStrategy estrategiaDeSesion(CsrfTokenRepository tokensCsrf) {
        return new CompositeSessionAuthenticationStrategy(List.of(
                new ChangeSessionIdAuthenticationStrategy(),
                new CsrfAuthenticationStrategy(tokensCsrf)));
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(@Value("${app.frontend-url:http://localhost:5173}") String origen) {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(origen.isBlank() ? List.of() : List.of(origen.strip()));
        cors.setAllowCredentials(true);
        cors.setAllowedMethods(List.of("GET", "HEAD", "POST", "PUT", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Content-Type", "X-CSRF-TOKEN"));

        var origenes = new UrlBasedCorsConfigurationSource();
        origenes.registerCorsConfiguration("/api/**", cors);
        return origenes;
    }
}
