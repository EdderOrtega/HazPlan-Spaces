package com.hazplan.spaces.service;

import com.hazplan.spaces.model.Space;
import com.hazplan.spaces.model.SpaceImage;
import com.hazplan.spaces.repository.SpaceImageRepository;
import com.hazplan.spaces.repository.SpaceRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class SpaceImageService {

    private static final Logger LOGGER = LoggerFactory.getLogger(SpaceImageService.class);
    private static final Path DIRECTORIO_IMAGENES = Path.of("uploads");
    private static final Pattern RUTA_IMAGEN = Pattern.compile(
            "uploads/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\\.(?:jpg|png))");

    private final SpaceImageRepository repositorioImagenes;
    private final SpaceRepository repositorioEspacios;
    private final CloudinaryService cloudinary;

    public SpaceImageService(SpaceImageRepository repositorioImagenes, SpaceRepository repositorioEspacios,
                             CloudinaryService cloudinary) {
        this.cloudinary = cloudinary;
        this.repositorioImagenes = repositorioImagenes;
        this.repositorioEspacios = repositorioEspacios;
    }

    public List<SpaceImage> getImagesBySpaceId(Long spaceId) {
        return repositorioImagenes.findBySpaceId(spaceId);
    }

    public Optional<Resource> getImageFile(Long spaceId, String nombre) {
        String rutaRegistrada = "uploads/" + nombre;
        if (!RUTA_IMAGEN.matcher(rutaRegistrada).matches()) {
            return Optional.empty();
        }

        boolean perteneceAlEspacio = getImagesBySpaceId(spaceId).stream()
                .anyMatch(imagen -> rutaRegistrada.equals(imagen.getImagePath()));
        if (!perteneceAlEspacio) {
            return Optional.empty();
        }

        if (cloudinary.activo()) {
            return Optional.of(cloudinary.imagen(nombre));
        }
        try {
            return resolverArchivoSeguro(rutaRegistrada)
                    .filter(Files::isReadable)
                    .map(FileSystemResource::new);
        } catch (IOException | SecurityException error) {
            return Optional.empty();
        }
    }

    void eliminarArchivoDeEspacio(Long id, String rutaRegistrada) {
        if (cloudinary.activo()) {
            if (rutaRegistrada != null) {
                var ruta = RUTA_IMAGEN.matcher(rutaRegistrada);
                if (ruta.matches()) {
                    cloudinary.eliminar(ruta.group(1));
                }
            }
            return;
        }
        try {
            Optional<Path> archivo = resolverArchivoSeguro(rutaRegistrada);
            if (archivo.isPresent()) {
                Files.deleteIfExists(archivo.get());
            }
        } catch (IOException | SecurityException error) {
            LOGGER.warn("El espacio {} ya se eliminó de la base de datos, pero no se pudo borrar una fotografía.", id, error);
        }
    }

    private Optional<Path> resolverArchivoSeguro(String rutaRegistrada) throws IOException {
        if (rutaRegistrada == null) {
            return Optional.empty();
        }
        Matcher ruta = RUTA_IMAGEN.matcher(rutaRegistrada);
        if (!ruta.matches()) {
            return Optional.empty();
        }

        Path directorio = DIRECTORIO_IMAGENES.toAbsolutePath().normalize();
        Path archivo = directorio.resolve(ruta.group(1)).normalize();
        if (!archivo.startsWith(directorio)) {
            return Optional.empty();
        }

        try {
            Path directorioReal = directorio.toRealPath();
            Path directorioEsperado = directorio.getParent().toRealPath().resolve(directorio.getFileName());
            if (!directorioReal.equals(directorioEsperado)
                    || !Files.readAttributes(archivo, BasicFileAttributes.class, LinkOption.NOFOLLOW_LINKS).isRegularFile()) {
                return Optional.empty();
            }
            Path archivoReal = archivo.toRealPath();
            if (!directorioReal.equals(archivoReal.getParent())) {
                return Optional.empty();
            }
            return Optional.of(archivoReal);
        } catch (NoSuchFileException error) {
            return Optional.empty();
        }
    }

    public SpaceImage uploadImage(Long spaceId, MultipartFile file) {
        Space espacio = repositorioEspacios.findById(spaceId)
                .orElseThrow(() -> new NoSuchElementException("Espacio no encontrado"));
        byte[] contenido = ValidacionImagen.leerContenido(file);
        String extension = ValidacionImagen.validarImagen(contenido, file.getContentType());
        String nombre = UUID.randomUUID() + "." + extension;
        Path destino = DIRECTORIO_IMAGENES.resolve(nombre);

        if (cloudinary.activo()) {
            cloudinary.subir(nombre, contenido);
        } else {
            guardarArchivo(destino, contenido);
        }
        try {
            return repositorioImagenes.saveAndFlush(new SpaceImage("uploads/" + nombre, espacio));
        } catch (RuntimeException error) {
            if (cloudinary.activo()) {
                cloudinary.eliminar(nombre);
            } else {
                eliminarArchivo(destino, error);
            }
            throw error;
        }
    }

    private void guardarArchivo(Path destino, byte[] contenido) {
        boolean creado = false;
        try {
            Files.createDirectories(DIRECTORIO_IMAGENES);
            try (OutputStream salida = Files.newOutputStream(
                    destino, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE)) {
                creado = true;
                salida.write(contenido);
            }
        } catch (IOException error) {
            if (creado) {
                eliminarArchivo(destino, error);
            }
            throw new UncheckedIOException("No se pudo guardar el archivo de imagen", error);
        }
    }

    private void eliminarArchivo(Path ruta, Exception errorOriginal) {
        try {
            Files.deleteIfExists(ruta);
        } catch (IOException | SecurityException errorEliminacion) {
            errorOriginal.addSuppressed(errorEliminacion);
        }
    }
}
