package com.hazplan.spaces.service;

import com.hazplan.spaces.model.Category;
import com.hazplan.spaces.repository.CategoryRepository;
import com.hazplan.spaces.repository.SpaceRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

import static java.nio.file.LinkOption.NOFOLLOW_LINKS;
import static java.nio.file.StandardOpenOption.CREATE_NEW;
import static java.nio.file.StandardOpenOption.WRITE;

@Service
public class CategoryService {

    private static final Logger LOGGER = LoggerFactory.getLogger(CategoryService.class);
    private static final Path UPLOADS = Path.of("uploads").toAbsolutePath().normalize();
    private static final Path DIRECTORIO = UPLOADS.resolve("categories");
    private static final String PREFIJO_RUTA = "uploads/categories/";
    private static final Pattern RUTA_IMAGEN = Pattern.compile(
            PREFIJO_RUTA + "([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\\.(?:jpg|png))");
    private static final String TITULO_DUPLICADO = "Ya existe una categoría con ese título.";
    private static final int CODIGO_MYSQL_CLAVE_DUPLICADA = 1062;

    private final CategoryRepository repositorio;

    private final SpaceRepository espacios;
    private final CloudinaryService cloudinary;

    public CategoryService(CategoryRepository repositorio, SpaceRepository espacios, CloudinaryService cloudinary) {
        this.cloudinary = cloudinary;
        this.espacios = espacios;
        this.repositorio = repositorio;
    }

    public List<Category> listarCategorias() {
        return repositorio.findAll();
    }

    public Category obtenerCategoria(Long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new NoSuchElementException("La categoría no existe."));
    }

    public Category registrarCategoria(String titulo, String descripcion, MultipartFile archivo) {
        if (titulo == null || titulo.isBlank()) {
            throw new IllegalArgumentException("El título es obligatorio.");
        }
        if (descripcion == null || descripcion.isBlank()) {
            throw new IllegalArgumentException("La descripción es obligatoria.");
        }
        titulo = titulo.strip();
        descripcion = descripcion.strip();
        if (titulo.codePointCount(0, titulo.length()) > 100) {
            throw new IllegalArgumentException("El título no puede superar los 100 caracteres.");
        }
        if (descripcion.getBytes(StandardCharsets.UTF_8).length > 65_535) {
            throw new IllegalArgumentException("La descripción no puede superar los 65 535 bytes en UTF-8.");
        }
        if (repositorio.existsByTitle(titulo)) {
            throw new IllegalArgumentException(TITULO_DUPLICADO);
        }

        byte[] contenido = ValidacionImagen.leerContenido(archivo);
        String extension = ValidacionImagen.validarImagen(contenido, archivo.getContentType());
        String nombre = UUID.randomUUID() + "." + extension;
        Path destino = DIRECTORIO.resolve(nombre);
        boolean archivoCreado = false;
        boolean registrada = false;
        try {
            if (cloudinary.activo()) {
                cloudinary.subir(nombre, contenido);
                archivoCreado = true;
            } else {
                Files.createDirectories(UPLOADS);
                validarDirectorio(UPLOADS);
                Files.createDirectories(DIRECTORIO);
                validarDirectorio(DIRECTORIO);
                try (OutputStream salida = Files.newOutputStream(destino, CREATE_NEW, WRITE)) {
                    archivoCreado = true;
                    salida.write(contenido);
                }
            }
            Category categoria = repositorio.saveAndFlush(new Category(titulo, descripcion, PREFIJO_RUTA + nombre));
            registrada = true;
            return categoria;
        } catch (IOException error) {
            throw new UncheckedIOException("No se pudo guardar la imagen de la categoría.", error);
        } catch (DataIntegrityViolationException error) {
            Throwable causa = error.getMostSpecificCause();
            if (error instanceof DuplicateKeyException
                    || (causa instanceof SQLException sql && sql.getErrorCode() == CODIGO_MYSQL_CLAVE_DUPLICADA)) {
                throw new IllegalArgumentException(TITULO_DUPLICADO);
            }
            throw error;
        } finally {
            if (archivoCreado && !registrada) {
                eliminarImagen(PREFIJO_RUTA + nombre);
            }
        }
    }

    public Optional<Resource> obtenerImagen(Long id) {
        String ruta = obtenerCategoria(id).getImagePath();
        if (cloudinary.activo()) {
            return nombreImagen(ruta).map(cloudinary::imagen);
        }
        return rutaSegura(ruta).map(FileSystemResource::new);
    }

    @Transactional
    public void eliminarCategoria(Long id) {
        Category categoria = repositorio.buscarParaEliminar(id)
                .orElseThrow(() -> new NoSuchElementException("La categoría no existe."));
        String ruta = categoria.getImagePath();
        espacios.desvincularCategoria(id);
        repositorio.delete(categoria);
        repositorio.flush();

        if (ruta != null && !repositorio.existsByImagePath(ruta)) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    eliminarImagen(ruta);
                }
            });
        }
    }

    private void eliminarImagen(String ruta) {
        if (cloudinary.activo()) {
            nombreImagen(ruta).ifPresent(cloudinary::eliminar);
        } else {
            rutaSegura(ruta).ifPresentOrElse(this::eliminarArchivoSinCategoria,
                    () -> LOGGER.warn("Imagen ausente o ruta no válida para la categoría"));
        }
    }

    private Optional<String> nombreImagen(String ruta) {
        if (ruta == null) {
            return Optional.empty();
        }
        var coincidencia = RUTA_IMAGEN.matcher(ruta);
        if (!coincidencia.matches()) {
            return Optional.empty();
        }

        return Optional.of(coincidencia.group(1));
    }

    private Optional<Path> rutaSegura(String ruta) {
        var nombre = nombreImagen(ruta);
        if (nombre.isEmpty()) {
            return Optional.empty();
        }
        Path archivo = DIRECTORIO.resolve(nombre.get()).normalize();
        if (!archivo.startsWith(DIRECTORIO)) {
            return Optional.empty();
        }
        try {
            validarDirectorio(UPLOADS);
            Path directorioReal = validarDirectorio(DIRECTORIO);
            if (!Files.isRegularFile(archivo, NOFOLLOW_LINKS) || !Files.isReadable(archivo)) {
                return Optional.empty();
            }
            Path archivoReal = archivo.toRealPath();
            if (!directorioReal.equals(archivoReal.getParent())) {
                return Optional.empty();
            }
            return Optional.of(archivoReal);
        } catch (IOException | SecurityException error) {
            return Optional.empty();
        }
    }

    private Path validarDirectorio(Path directorio) throws IOException {
        Path real = directorio.toRealPath();
        Path esperado = directorio.getParent().toRealPath().resolve(directorio.getFileName());
        if (!real.equals(esperado) || !Files.isDirectory(real, NOFOLLOW_LINKS)) {
            throw new IOException("Directorio de imágenes no válido.");
        }
        return real;
    }

    private void eliminarArchivoSinCategoria(Path destino) {
        try {
            validarDirectorio(UPLOADS);
            validarDirectorio(DIRECTORIO);
            Files.deleteIfExists(destino);
        } catch (IOException | SecurityException error) {
            LOGGER.warn("No se pudo retirar una imagen de categoría sin referencia.", error);
        }
    }
}
