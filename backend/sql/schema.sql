CREATE DATABASE IF NOT EXISTS qr_restaurant
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE qr_restaurant;

CREATE TABLE IF NOT EXISTS food_item (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(500),
    category VARCHAR(60) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    available BOOLEAN NOT NULL DEFAULT TRUE,
    image_url VARCHAR(500),
    PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS restaurant_table (
    id BIGINT NOT NULL AUTO_INCREMENT,
    table_number INT NOT NULL,
    qr_token VARCHAR(64) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_restaurant_table_number UNIQUE (table_number),
    CONSTRAINT uk_restaurant_table_qr_token UNIQUE (qr_token)
);

CREATE TABLE IF NOT EXISTS orders (
    id BIGINT NOT NULL AUTO_INCREMENT,
    table_id BIGINT NOT NULL,
    tracking_token VARCHAR(64) NOT NULL,
    status VARCHAR(20) NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    notes VARCHAR(500),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_orders_tracking_token UNIQUE (tracking_token),
    CONSTRAINT fk_orders_table FOREIGN KEY (table_id)
        REFERENCES restaurant_table (id)
);

CREATE TABLE IF NOT EXISTS order_item (
    id BIGINT NOT NULL AUTO_INCREMENT,
    order_id BIGINT NOT NULL,
    food_item_id BIGINT NULL,
    item_name VARCHAR(120) NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    quantity INT NOT NULL,
    line_total DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_order_item_order FOREIGN KEY (order_id)
        REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_item_food_item FOREIGN KEY (food_item_id)
        REFERENCES food_item (id) ON DELETE SET NULL
);
