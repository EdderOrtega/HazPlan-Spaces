-- HazPlan Spaces | Datos ficticios para MySQL 8.0.16 o posterior.
-- Importar UNA sola vez, antes de iniciar Spring Boot. Requiere una base nueva.
-- Si hazplan_spaces_demo ya existe, detener la importación. No usar --force.
-- El backend copia automáticamente las fotografías de la demo al iniciar.
SET NAMES utf8mb4;

CREATE DATABASE hazplan_spaces_demo CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE hazplan_spaces_demo;

CREATE TABLE hazplan_spaces_demo.`users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `email` varchar(150) NOT NULL,
  `first_name` varchar(80) NOT NULL,
  `last_name` varchar(80) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` varchar(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK6dotkott2kjsp8vw4d0m25fb7` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE hazplan_spaces_demo.`categories` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `description` text NOT NULL,
  `image_path` varchar(255) DEFAULT NULL,
  `title` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKtkwloef0k6ccv94cipgnmvma8` (`title`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE hazplan_spaces_demo.`features` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `icon` varchar(50) NOT NULL,
  `name` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKb6qhwd2ah4bi6b4dlaflberpm` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE hazplan_spaces_demo.`spaces` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `description` text NOT NULL,
  `location` varchar(200) NOT NULL,
  `name` varchar(150) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `category_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKjnexjgvewe6qb5c5kehqiijgc` (`name`),
  KEY `FK1o4d0738l6x4hnn7arvr4s891` (`category_id`),
  CONSTRAINT `FK1o4d0738l6x4hnn7arvr4s891` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE hazplan_spaces_demo.`space_images` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `image_path` varchar(255) NOT NULL,
  `space_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK9f50voo0hn2hs0nhbkyqfob8a` (`space_id`),
  CONSTRAINT `FK9f50voo0hn2hs0nhbkyqfob8a` FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE hazplan_spaces_demo.`space_features` (
  `space_id` bigint NOT NULL,
  `feature_id` bigint NOT NULL,
  PRIMARY KEY (`space_id`,`feature_id`),
  KEY `FK5qqcbe3e0dvya7fawekef0wej` (`feature_id`),
  CONSTRAINT `FK5qqcbe3e0dvya7fawekef0wej` FOREIGN KEY (`feature_id`) REFERENCES `features` (`id`),
  CONSTRAINT `FKgmiwlhg3use8tdq71qn8w1j9t` FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE hazplan_spaces_demo.`space_policies` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `description` text NOT NULL,
  `title` varchar(100) NOT NULL,
  `space_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_space_policy_title` (`space_id`,`title`),
  CONSTRAINT `FKde3k2bx1q3s0saqkn8nc9vejy` FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE hazplan_spaces_demo.`favorites` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `space_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_favorites_user_space` (`user_id`,`space_id`),
  KEY `idx_favorites_user_created` (`user_id`,`created_at`,`id`),
  KEY `idx_favorites_space` (`space_id`),
  CONSTRAINT `FK4joxfdinlamqfneusht6n7beq` FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`),
  CONSTRAINT `FKk7du8b8ewipawnnpg76d55fus` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE hazplan_spaces_demo.`reservations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `daily_price` decimal(10,2) DEFAULT NULL,
  `end_date` date NOT NULL,
  `start_date` date NOT NULL,
  `total_price` decimal(13,2) DEFAULT NULL,
  `space_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_reservations_space_dates` (`space_id`,`start_date`,`end_date`),
  KEY `idx_reservations_dates_space` (`end_date`,`start_date`,`space_id`),
  KEY `idx_reservations_user_date` (`user_id`,`start_date`),
  CONSTRAINT `FKamig3ih2d03a4kb15cuoax1rm` FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`),
  CONSTRAINT `FKb5g9io5h54iwl2inkno50ppln` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE hazplan_spaces_demo.`reviews` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `comment` text,
  `created_at` datetime(6) NOT NULL,
  `rating` int NOT NULL,
  `reservation_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKlrro92kb91nud7g0x8dcuw3kc` (`reservation_id`),
  CONSTRAINT `FK4mjgyh1vc99vaf9l18j2ejc89` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`id`),
  CONSTRAINT `reviews_chk_1` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

START TRANSACTION;

-- Cuentas ficticias sin acceso publicado, todas con rol USER.
INSERT INTO hazplan_spaces_demo.users (id, first_name, last_name, email, password, role) VALUES
  (1, 'Alma', 'Del Río', 'visitante1@example.invalid', '$2a$10$e2/SWNPX33PCAB2McBKhJOe.y1Y92MRlDePeRJ.6lp5SXtRlw/W0C', 'USER'),
  (2, 'Hugo', 'Villar', 'visitante2@example.invalid', '$2a$10$84Jqq0lwHoeDmLRFvObCT.vZCClIzEs2P/QCxqnyo7Ab1TdUtOBwq', 'USER'),
  (3, 'Mara', 'Del Monte', 'visitante3@example.invalid', '$2a$10$dzEuTou4mkSyhP.NBtd8WeS20JV5fudFaeFi0jvJukCdVtp0AgtJu', 'USER'),
  (4, 'Teo', 'Ríos', 'visitante4@example.invalid', '$2a$10$8h.YzdbHDtaP15FAoJUJce5r1Y/.F1GTEAgD6qGuYw2DlFsVmeQhK', 'USER');

INSERT INTO hazplan_spaces_demo.categories (id, title, description, image_path) VALUES
  (1, 'Pádel', 'Canchas de cristal para jugar en parejas y organizar torneos.', 'uploads/categories/1dc7f9be-f246-4619-8e69-6072d2db450a.jpg'),
  (2, 'Fútbol', 'Campos de pasto sintético para ligas y partidos entre amigos.', 'uploads/categories/10661f9f-95f2-4a03-bcbc-cf78fd46f62d.jpg'),
  (3, 'Tenis', 'Canchas de arcilla y superficie dura para practicar o competir.', 'uploads/categories/59568cb6-0098-47e1-919d-9e4559bd5b1f.jpg'),
  (4, 'Quintas', 'Jardines privados con alberca para convivencias familiares.', 'uploads/categories/56d1d6bc-a80b-4ea5-bd09-bb33d2596977.jpg'),
  (5, 'Salones', 'Recintos con mobiliario para celebraciones y eventos de empresa.', 'uploads/categories/61f6950b-b55f-48e4-99aa-e9c7de5d6c47.jpg'),
  (6, 'Terrazas', 'Espacios abiertos para comer y disfrutar de la ciudad.', 'uploads/categories/c9cba02e-e363-4117-89f1-3bdbc21e13be.jpg');

INSERT INTO hazplan_spaces_demo.features (id, name, icon) VALUES
  (1, 'Estacionamiento', 'parking'),
  (2, 'Alberca', 'pool'),
  (3, 'Wi-Fi', 'wifi'),
  (4, 'Climatización', 'air-conditioning'),
  (5, 'Baños', 'bathroom'),
  (6, 'Iluminación', 'lighting'),
  (7, 'Asador', 'grill'),
  (8, 'Regaderas', 'shower'),
  (9, 'Área techada', 'covered'),
  (10, 'Vestidores', 'changing-room'),
  (11, 'Acceso sin escalones', 'accessibility'),
  (12, 'Equipo de sonido', 'sound'),
  (13, 'Jardín', 'garden'),
  (14, 'Cocina', 'kitchen'),
  (15, 'Mesas y sillas', 'furniture'),
  (16, 'Equipo deportivo', 'sports-equipment'),
  (17, 'Agua potable', 'drinking-water');

INSERT INTO hazplan_spaces_demo.spaces (id, name, location, price, description, category_id) VALUES
  (1, 'Pádel Mirador de la Sierra', 'Valle Poniente, Santa Catarina', 1450, 'Cancha panorámica de superficie azul al aire libre con vista a la sierra. Hay iluminación para partidos al atardecer y regaderas junto a los vestidores.', 1),
  (2, 'Pádel Bajo Techo Norte', 'Anáhuac, San Nicolás de los Garza', 1850, 'Cancha de cristal bajo cubierta alta con ventilación lateral. Incluye cuatro palas y pelotas para sesiones de entrenamiento o partidos entre amigos.', 1),
  (3, 'Campo Siete Encinos', 'Contry, Monterrey', 2350, 'Campo de fútbol siete con pasto sintético y espacio para suplentes junto a la línea lateral. Ambos equipos disponen de vestidores y regaderas.', 2),
  (4, 'Fútbol Cinco La Estación', 'Centro, Guadalupe', 1650, 'Cancha compacta de fútbol rápido con malla perimetral e iluminación para jugar al caer la tarde. Incluye balones y dos juegos de casacas.', 2),
  (5, 'Tenis Arcilla del Valle', 'Del Valle, San Pedro Garza García', 1250, 'Cancha de arcilla rodeada de árboles para practicar el saque o jugar dobles. Cuenta con un área de descanso y agua para los jugadores.', 3),
  (6, 'Tenis Horizonte Azul', 'Cumbres, Monterrey', 1100, 'Cancha de superficie dura con fondo azul y zona exterior verde. El espacio libre detrás de las líneas permite entrenar el servicio y jugar puntos largos.', 3),
  (7, 'Quinta Los Naranjales', 'El Barrial, Santiago', 4700, 'Jardín con alberca, palapa y asador para convivencias de hasta 35 personas. Las mesas bajo techo permiten servir la comida cerca del jardín.', 4),
  (8, 'Quinta Sendero del Roble', 'Huinalá, Apodaca', 3950, 'Quinta privada con césped amplio, alberca y corredor sombreado. Hay espacio para juegos de jardín y una comida familiar de hasta 28 invitados.', 4),
  (9, 'Salón Ámbar del Parque', 'Obispado, Monterrey', 7200, 'Salón de ambiente cálido con mesas redondas, iluminación colgante y acabados de madera. Admite cenas y aniversarios para hasta 70 personas.', 5),
  (10, 'Salón Ventanal Blanco', 'Valle Oriente, San Pedro Garza García', 9800, 'Salón de doble altura con ventanales y luz natural. Incluye climatización, cocina de apoyo y mobiliario para reuniones de hasta 100 asistentes.', 5),
  (11, 'Terraza Alto del Centro', 'Barrio Antiguo, Monterrey', 3600, 'Terraza elevada con pérgola, luces cálidas y vista a la ciudad. Las mesas se pueden agrupar para una cena al atardecer con hasta 32 asistentes.', 6),
  (12, 'Terraza Patio de Limones', 'Las Puentes, San Nicolás de los Garza', 2850, 'Patio con cítricos en macetas, piso de mosaico y barra techada. Las mesas pequeñas permiten organizar desayunos y talleres de hasta 24 personas.', 6);

INSERT INTO hazplan_spaces_demo.space_features (space_id, feature_id) VALUES
  (1, 1),
  (1, 5),
  (1, 6),
  (1, 8),
  (1, 10),
  (1, 17),
  (2, 5),
  (2, 6),
  (2, 9),
  (2, 16),
  (2, 17),
  (3, 1),
  (3, 5),
  (3, 8),
  (3, 10),
  (3, 16),
  (4, 1),
  (4, 5),
  (4, 6),
  (4, 16),
  (4, 17),
  (5, 1),
  (5, 5),
  (5, 8),
  (5, 17),
  (6, 5),
  (6, 6),
  (6, 10),
  (6, 16),
  (6, 17),
  (7, 1),
  (7, 2),
  (7, 5),
  (7, 7),
  (7, 9),
  (7, 13),
  (7, 15),
  (8, 1),
  (8, 2),
  (8, 5),
  (8, 9),
  (8, 13),
  (8, 15),
  (9, 1),
  (9, 4),
  (9, 5),
  (9, 11),
  (9, 12),
  (9, 15),
  (10, 1),
  (10, 3),
  (10, 4),
  (10, 5),
  (10, 11),
  (10, 14),
  (10, 15),
  (11, 3),
  (11, 5),
  (11, 6),
  (11, 9),
  (11, 15),
  (12, 3),
  (12, 5),
  (12, 9),
  (12, 11),
  (12, 15),
  (12, 17);

INSERT INTO hazplan_spaces_demo.space_policies (space_id, title, description) VALUES
  (1, 'Calzado', 'Usa tenis con suela apta para césped sintético. Deja el calzado de calle en los vestidores.'),
  (1, 'Zona de juego', 'Pueden entrar cuatro jugadores a la vez. Quienes esperan turno deben permanecer fuera de la cancha.'),
  (2, 'Préstamo de equipo', 'Recoge las palas en recepción y devuelve las cuatro al finalizar la jornada.'),
  (2, 'Bebidas', 'Lleva agua en un recipiente con tapa. Deja las bebidas fuera de la superficie de juego.'),
  (3, 'Equipos', 'Cada lado puede tener hasta siete jugadores en el campo, incluido el portero.'),
  (3, 'Cuidado del pasto', 'Usa calzado multitaco de goma. No se permite jugar con tachones de metal.'),
  (4, 'Partidos', 'Organiza equipos de cinco y realiza los cambios por la puerta lateral con el balón detenido.'),
  (4, 'Material', 'Al terminar, deposita las casacas en el cesto y entrega los balones en recepción.'),
  (5, 'Suela para arcilla', 'Entra con tenis para tierra batida y limpia las suelas en el cepillo de la salida.'),
  (5, 'Mantenimiento', 'Pasa la red de arrastre al terminar cada sesión y avisa si encuentras una zona encharcada.'),
  (6, 'Acceso a la pista', 'Espera a que concluya el punto antes de cruzar detrás de los jugadores.'),
  (6, 'Superficie', 'Usa calzado que no deje marcas y mantén las sillas fuera de las líneas de juego.'),
  (7, 'Alberca', 'Los menores deben estar acompañados por una persona adulta. No introduzcas envases de vidrio en el área de agua.'),
  (7, 'Asador', 'Utiliza carbón únicamente en el asador y deja las brasas apagadas al salir.'),
  (8, 'Invitados', 'El aforo de 28 personas incluye a los menores. Comparte la lista de asistentes al llegar.'),
  (8, 'Cuidado del jardín', 'Coloca las mesas en el corredor y evita fijar estructuras con estacas sobre el césped.'),
  (9, 'Montaje', 'Coordina la distribución de mesas antes del evento y conserva libres las salidas.'),
  (9, 'Decoración', 'Usa centros de mesa independientes. No fijes adornos a las lámparas ni a los muros.'),
  (10, 'Proveedores', 'Los proveedores deben ingresar por el acceso de servicio y retirar su equipo el mismo día.'),
  (10, 'Cocina de apoyo', 'Utiliza la cocina para servir y conservar alimentos. No instales equipos de gas adicionales.'),
  (11, 'Volumen', 'Mantén la música a volumen de conversación a partir de las 22:00.'),
  (11, 'Perímetro', 'Mantén libre el paso junto a los barandales y no coloques objetos sobre ellos.'),
  (12, 'Mobiliario', 'Mueve las mesas entre dos personas para cuidar el piso y devuélvelas a su lugar.'),
  (12, 'Barra', 'Retira los alimentos y utensilios al terminar. Separa el vidrio en el contenedor de la barra.');

INSERT INTO hazplan_spaces_demo.space_images (space_id, image_path) VALUES
  (1, 'uploads/efe8194f-6e75-4874-ae8a-0cf6612deca4.jpg'),
  (1, 'uploads/af68f047-b172-4de9-93e5-0765ccc26df2.jpg'),
  (2, 'uploads/358e7605-8bc1-46a4-855d-99ed9262a92e.jpg'),
  (2, 'uploads/51df3c26-b285-4f1f-aea0-7e3cefea9d2c.jpg'),
  (3, 'uploads/54ea9bd1-e6ab-401a-b2a7-a4588cd841c7.jpg'),
  (3, 'uploads/8a13844b-fd24-4e0b-ae47-a0358af060e3.jpg'),
  (4, 'uploads/36a31188-56fd-4a59-9e62-a45d83a5fa1d.jpg'),
  (4, 'uploads/6ce0feeb-fd57-4d75-aa65-1710b8caf019.jpg'),
  (5, 'uploads/6f9d9b53-fe42-4d8f-8bce-9e03d55826f9.jpg'),
  (5, 'uploads/6a780eca-2131-474e-ba01-0280610e570e.jpg'),
  (6, 'uploads/1450400a-d959-4617-a56a-b689086e0fca.jpg'),
  (6, 'uploads/b71c3219-9eeb-4361-8315-d754e7dade6b.jpg'),
  (7, 'uploads/8910d614-9bb7-4c10-8ecf-78947a09def4.jpg'),
  (7, 'uploads/9d574626-a3ce-4bfa-bf15-b40e2729a6ff.jpg'),
  (8, 'uploads/3ff06e40-8bae-4cc3-af97-48fb0eb94421.jpg'),
  (8, 'uploads/e880d402-4db4-49c6-8c67-e745dea4f213.jpg'),
  (9, 'uploads/ac4248b7-877d-49dc-8e0e-d5e4c083fc86.jpg'),
  (9, 'uploads/3cb1e7af-7b25-4c80-8a55-eeff6c6ed20e.jpg'),
  (10, 'uploads/2c3e8721-4f85-4411-bc49-c3b07251584b.jpg'),
  (10, 'uploads/3c271342-a341-49a3-814a-ac4fe600441d.jpg'),
  (11, 'uploads/47ae8776-f6d2-40fa-9bbd-f630dd4b887e.jpg'),
  (11, 'uploads/f1a6d3fd-c94d-4082-9981-b0b4658d7ca5.jpg'),
  (12, 'uploads/7630bdd6-941f-41d9-b5cb-020ed4f67c93.jpg'),
  (12, 'uploads/06f82b6a-0835-49f5-a6df-ad8f7c4407ce.jpg');

-- Monterrey (UTC-06:00). No requiere cargar las tablas de zonas horarias de MySQL.
SET @hoy = DATE(UTC_TIMESTAMP() - INTERVAL 6 HOUR);

-- Las últimas seis reservas son futuras. El precio incluye ambos días extremos.
INSERT INTO hazplan_spaces_demo.reservations (id, user_id, space_id, start_date, end_date, daily_price, total_price, created_at) VALUES
  (1, 1, 1, DATE_SUB(@hoy, INTERVAL 49 DAY), DATE_SUB(@hoy, INTERVAL 49 DAY), 1450, 1450, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 57 DAY), '10:00:00')),
  (2, 2, 1, DATE_SUB(@hoy, INTERVAL 21 DAY), DATE_SUB(@hoy, INTERVAL 20 DAY), 1450, 2900, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 29 DAY), '10:00:00')),
  (3, 3, 2, DATE_SUB(@hoy, INTERVAL 16 DAY), DATE_SUB(@hoy, INTERVAL 16 DAY), 1850, 1850, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 24 DAY), '10:00:00')),
  (4, 4, 3, DATE_SUB(@hoy, INTERVAL 26 DAY), DATE_SUB(@hoy, INTERVAL 26 DAY), 2350, 2350, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 34 DAY), '10:00:00')),
  (5, 2, 3, DATE_SUB(@hoy, INTERVAL 9 DAY), DATE_SUB(@hoy, INTERVAL 9 DAY), 2350, 2350, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 17 DAY), '10:00:00')),
  (6, 1, 4, DATE_SUB(@hoy, INTERVAL 20 DAY), DATE_SUB(@hoy, INTERVAL 20 DAY), 1650, 1650, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 28 DAY), '10:00:00')),
  (7, 3, 5, DATE_SUB(@hoy, INTERVAL 32 DAY), DATE_SUB(@hoy, INTERVAL 31 DAY), 1250, 2500, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 40 DAY), '10:00:00')),
  (8, 4, 6, DATE_SUB(@hoy, INTERVAL 19 DAY), DATE_SUB(@hoy, INTERVAL 19 DAY), 1100, 1100, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 27 DAY), '10:00:00')),
  (9, 2, 7, DATE_SUB(@hoy, INTERVAL 45 DAY), DATE_SUB(@hoy, INTERVAL 45 DAY), 4700, 4700, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 53 DAY), '10:00:00')),
  (10, 1, 7, DATE_SUB(@hoy, INTERVAL 12 DAY), DATE_SUB(@hoy, INTERVAL 11 DAY), 4700, 9400, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 20 DAY), '10:00:00')),
  (11, 3, 8, DATE_SUB(@hoy, INTERVAL 7 DAY), DATE_SUB(@hoy, INTERVAL 7 DAY), 3950, 3950, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 15 DAY), '10:00:00')),
  (12, 4, 9, DATE_SUB(@hoy, INTERVAL 36 DAY), DATE_SUB(@hoy, INTERVAL 36 DAY), 7200, 7200, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 44 DAY), '10:00:00')),
  (13, 2, 9, DATE_SUB(@hoy, INTERVAL 5 DAY), DATE_SUB(@hoy, INTERVAL 5 DAY), 7200, 7200, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 13 DAY), '10:00:00')),
  (14, 1, 11, DATE_SUB(@hoy, INTERVAL 30 DAY), DATE_SUB(@hoy, INTERVAL 30 DAY), 3600, 3600, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 38 DAY), '10:00:00')),
  (15, 1, 1, DATE_ADD(@hoy, INTERVAL 3 DAY), DATE_ADD(@hoy, INTERVAL 4 DAY), 1450, 2900, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 2 DAY), '10:00:00')),
  (16, 2, 3, DATE_ADD(@hoy, INTERVAL 7 DAY), DATE_ADD(@hoy, INTERVAL 7 DAY), 2350, 2350, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 2 DAY), '10:00:00')),
  (17, 3, 5, DATE_ADD(@hoy, INTERVAL 2 DAY), DATE_ADD(@hoy, INTERVAL 2 DAY), 1250, 1250, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 2 DAY), '10:00:00')),
  (18, 4, 7, DATE_ADD(@hoy, INTERVAL 6 DAY), DATE_ADD(@hoy, INTERVAL 8 DAY), 4700, 14100, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 2 DAY), '10:00:00')),
  (19, 1, 9, DATE_ADD(@hoy, INTERVAL 12 DAY), DATE_ADD(@hoy, INTERVAL 12 DAY), 7200, 7200, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 2 DAY), '10:00:00')),
  (20, 2, 11, DATE_ADD(@hoy, INTERVAL 14 DAY), DATE_ADD(@hoy, INTERVAL 15 DAY), 3600, 7200, TIMESTAMP(DATE_SUB(@hoy, INTERVAL 2 DAY), '10:00:00'));

INSERT INTO hazplan_spaces_demo.reviews (reservation_id, rating, comment, created_at) VALUES
  (1, 5, 'Las cuatro paredes se ven muy bien al atardecer. Nos alcanzó el tiempo para jugar una liguilla.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 48 DAY), '18:00:00')),
  (2, 4, 'La pista estaba lista al llegar. Conviene llevar una gorra para los primeros partidos.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 19 DAY), '18:00:00')),
  (3, 5, 'Las palas nos sirvieron para que dos amigos probaran el pádel por primera vez.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 15 DAY), '18:00:00')),
  (4, 4, 'Hicimos un torneo de seis equipos. Se agradecen las regaderas al terminar.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 25 DAY), '18:00:00')),
  (5, 5, 'Buen rebote del balón y espacio para que los suplentes sigan el partido.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 8 DAY), '18:00:00')),
  (6, 4, 'La iluminación funcionó bien en la final. El estacionamiento se llenó temprano.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 19 DAY), '18:00:00')),
  (7, 5, 'La arcilla estaba pareja y la sombra de los árboles hizo más agradable el entrenamiento.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 30 DAY), '18:00:00')),
  (8, 4, 'Hay buen espacio para practicar el saque y el fondo de la pista se distingue muy bien.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 18 DAY), '18:00:00')),
  (9, 5, 'Nos reunimos en familia. Desde la palapa se ve la alberca y el asador queda a unos pasos.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 44 DAY), '18:00:00')),
  (10, 5, 'La sombra de la palapa nos permitió comer afuera incluso al mediodía.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 10 DAY), '18:00:00')),
  (11, 4, 'Los niños aprovecharon el jardín. Recomiendo llegar con tiempo para acomodar las mesas.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 6 DAY), '18:00:00')),
  (12, 5, 'Las luces cálidas quedaron muy bien en las fotos de la cena.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 35 DAY), '18:00:00')),
  (13, 4, 'Fue fácil organizar las mesas y nos quedó espacio para bailar.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 4 DAY), '18:00:00')),
  (14, 5, 'Reservamos para una cena de equipo y alcanzamos a ver la puesta de sol desde la terraza.', TIMESTAMP(DATE_SUB(@hoy, INTERVAL 29 DAY), '18:00:00'));

COMMIT;
