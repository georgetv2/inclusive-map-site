CREATE TABLE IF NOT EXISTS place_photos (
  id varchar(64) NOT NULL PRIMARY KEY,
  place_id varchar(64) DEFAULT NULL,
  status varchar(32) DEFAULT NULL,
  payload longtext NOT NULL,
  KEY idx_place_photos_place (place_id),
  KEY idx_place_photos_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS place_reviews (
  place_id varchar(64) NOT NULL PRIMARY KEY,
  payload longtext NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS api_tokens (
  id varchar(64) NOT NULL PRIMARY KEY,
  token_hash varchar(64) DEFAULT NULL,
  user_id varchar(64) DEFAULT NULL,
  expires_at bigint DEFAULT NULL,
  payload longtext NOT NULL,
  UNIQUE KEY idx_api_tokens_hash (token_hash),
  KEY idx_api_tokens_user (user_id),
  KEY idx_api_tokens_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
