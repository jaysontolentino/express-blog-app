-- schema.sql  (run this once to bootstrap your DB)

CREATE DATABASE IF NOT EXISTS blog_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE blog_db;

-- Users table
CREATE TABLE users (
  id          CHAR(36)     NOT NULL PRIMARY KEY,        -- UUID
  username    VARCHAR(50)  NOT NULL UNIQUE,
  email       VARCHAR(191) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,                    -- bcrypt hash
  role        ENUM('user','admin') NOT NULL DEFAULT 'user',
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  avatar_url  VARCHAR(512) DEFAULT NULL,
  meta        JSON         DEFAULT NULL,                -- flexible extras
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role  (role)
);

-- Posts table
CREATE TABLE posts (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  user_id      CHAR(36)     NOT NULL,
  title        VARCHAR(255) NOT NULL,
  slug         VARCHAR(255) NOT NULL UNIQUE,
  body         LONGTEXT     NOT NULL,
  excerpt      TEXT         DEFAULT NULL,
  status       ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  cover_image  VARCHAR(512) DEFAULT NULL,
  tags         JSON         DEFAULT NULL,               -- ["nodejs","mysql"]
  view_count   INT UNSIGNED NOT NULL DEFAULT 0,
  published_at TIMESTAMP    DEFAULT NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_status_pub (status, published_at),
  INDEX idx_slug       (slug),
  FULLTEXT INDEX ft_search (title, body)               -- for search
);

-- Comments table
CREATE TABLE comments (
  id         CHAR(36)  NOT NULL PRIMARY KEY,
  post_id    CHAR(36)  NOT NULL,
  user_id    CHAR(36)  NOT NULL,
  parent_id  CHAR(36)  DEFAULT NULL,                   -- threaded replies
  body       TEXT      NOT NULL,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id)   REFERENCES posts(id)    ON DELETE CASCADE,
  FOREIGN KEY (user_id)   REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE SET NULL,
  INDEX idx_post (post_id)
);

-- Session table (managed by connect-mysql2)
CREATE TABLE sessions (
  session_id VARCHAR(128) NOT NULL PRIMARY KEY,
  expires    INT UNSIGNED NOT NULL,
  data       MEDIUMTEXT,
  INDEX idx_expires (expires)
);