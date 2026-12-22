package com.hazplan.spaces.service;

import com.hazplan.spaces.model.Reservation;
import com.hazplan.spaces.model.Space;
import com.hazplan.spaces.model.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final Locale MEXICO = Locale.forLanguageTag("es-MX");
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("d 'de' MMMM 'de' yyyy", MEXICO);

    private final JavaMailSender correo;
    private final boolean habilitado;
    private final String remitente;

    public EmailService(JavaMailSender correo, @Value("${app.mail.enabled}") String habilitado,
                        @Value("${app.mail.from}") String remitente) {
        this.correo = correo;
        this.habilitado = Boolean.parseBoolean(habilitado);
        this.remitente = remitente;
    }

    public void programarConfirmacion(Reservation reserva, long dias) {
        if (!habilitado) return;

        User usuario = reserva.getUser();
        Space espacio = reserva.getSpace();
        SimpleMailMessage mensaje = new SimpleMailMessage();
        mensaje.setFrom(remitente);
        mensaje.setTo(usuario.getEmail());
        mensaje.setSubject("HazPlan Spaces - Confirmación de reservación");
        mensaje.setText(String.format(MEXICO, """
                Hola, %s:

                Tu reservación #%d está confirmada.

                Espacio: %s
                Ubicación: %s
                Fecha inicial: %s
                Fecha final: %s
                Días reservados: %d

                Tarifa diaria: $%,.2f MXN
                Importe total: $%,.2f MXN

                ¡Gracias por reservar con HazPlan Spaces!
                """, usuario.getFirstName(), reserva.getId(), espacio.getName(), espacio.getLocation(),
                FECHA.format(reserva.getStartDate()), FECHA.format(reserva.getEndDate()), dias,
                reserva.getDailyPrice(), reserva.getTotalPrice()));

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    correo.send(mensaje);
                } catch (RuntimeException error) {
                    log.warn("La reservación se confirmó, pero no se pudo enviar el correo de confirmación.");
                }
            }
        });
    }
}
