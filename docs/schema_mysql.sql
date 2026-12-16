-- TripMix: схема БД для MySQL / MariaDB (phpMyAdmin -> Импорт). Сгенерировано из app/models.py
-- Сначала: CREATE DATABASE tripmix CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; USE tripmix;

CREATE TABLE entertainments (
	id INTEGER NOT NULL AUTO_INCREMENT, 
	name VARCHAR(200) NOT NULL, 
	city VARCHAR(100) NOT NULL, 
	address VARCHAR(255) NOT NULL, 
	description TEXT NOT NULL, 
	work_hours VARCHAR(50), 
	price INTEGER NOT NULL, 
	lat FLOAT NOT NULL, 
	lng FLOAT NOT NULL, 
	pic VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE hotels (
	id INTEGER NOT NULL AUTO_INCREMENT, 
	name VARCHAR(200) NOT NULL, 
	city VARCHAR(100) NOT NULL, 
	address VARCHAR(255) NOT NULL, 
	description TEXT NOT NULL, 
	price INTEGER NOT NULL, 
	rating FLOAT NOT NULL, 
	lat FLOAT NOT NULL, 
	lng FLOAT NOT NULL, 
	photos JSON, 
	pic VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE tickets (
	id INTEGER NOT NULL AUTO_INCREMENT, 
	kind VARCHAR(50) NOT NULL, 
	direction VARCHAR(200) NOT NULL, 
	travel_date DATE, 
	price INTEGER NOT NULL, 
	address VARCHAR(255) NOT NULL, 
	description TEXT NOT NULL, 
	lat FLOAT NOT NULL, 
	lng FLOAT NOT NULL, 
	pic VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE users (
	id INTEGER NOT NULL AUTO_INCREMENT, 
	name VARCHAR(100) NOT NULL, 
	email VARCHAR(255) NOT NULL, 
	password_hash VARCHAR(255) NOT NULL, 
	is_admin BOOL NOT NULL, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE sessions (
	id INTEGER NOT NULL AUTO_INCREMENT, 
	user_id INTEGER NOT NULL, 
	token_hash VARCHAR(64) NOT NULL, 
	created_at DATETIME NOT NULL, 
	expires_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE trips (
	id INTEGER NOT NULL AUTO_INCREMENT, 
	user_id INTEGER NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	city VARCHAR(100) NOT NULL, 
	start_date DATE NOT NULL, 
	end_date DATE NOT NULL, 
	guests INTEGER NOT NULL, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE route_points (
	id INTEGER NOT NULL AUTO_INCREMENT, 
	trip_id INTEGER NOT NULL, 
	object_type VARCHAR(10) NOT NULL, 
	object_id INTEGER NOT NULL, 
	position INTEGER NOT NULL, 
	lat FLOAT NOT NULL, 
	lng FLOAT NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_point_object UNIQUE (trip_id, object_type, object_id), 
	FOREIGN KEY(trip_id) REFERENCES trips (id) ON DELETE CASCADE
);
