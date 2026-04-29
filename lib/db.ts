import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "db.sqlite");

const db = new Database(dbPath);

// Initialize tables if not exist
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  email_verified INTEGER NOT NULL DEFAULT 0,
  email_verification_token TEXT,
  is_admin INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  bio TEXT,
  theme TEXT DEFAULT 'slate_galaxy',
  avatar_url TEXT,
  notify_new_articles INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  content TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  dislikes INTEGER NOT NULL DEFAULT 0,
  author_id TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL,
  user_id TEXT,
  parent_id TEXT,
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  likes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  article_id TEXT,
  dismissed INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS article_reactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  article_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('like', 'dislike')),
  created_at TEXT NOT NULL,
  UNIQUE (user_id, article_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS comment_reactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  comment_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('like')),
  created_at TEXT NOT NULL,
  UNIQUE (user_id, comment_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE
);
`);

// Best-effort migrations to add likes/dislikes columns if missing
try {
  db.prepare("ALTER TABLE articles ADD COLUMN likes INTEGER NOT NULL DEFAULT 0").run();
} catch {}
try {
  db.prepare("ALTER TABLE articles ADD COLUMN dislikes INTEGER NOT NULL DEFAULT 0").run();
} catch {}

// Reset likes/dislikes to 0; they will be recomputed from article_reactions going forward
try {
  db.prepare("UPDATE articles SET likes = 0, dislikes = 0").run();
} catch {}

// Clear any old reactions from previous schema
try {
  db.prepare("DELETE FROM article_reactions").run();
} catch {}

// Add author_id to articles if missing
try {
  db.prepare("ALTER TABLE articles ADD COLUMN author_id TEXT").run();
} catch {}

// Best-effort migrations to add reply/reaction fields to comments
try {
  db.prepare("ALTER TABLE comments ADD COLUMN user_id TEXT").run();
} catch {}
try {
  db.prepare("ALTER TABLE comments ADD COLUMN parent_id TEXT").run();
} catch {}
try {
  db.prepare("ALTER TABLE comments ADD COLUMN likes INTEGER NOT NULL DEFAULT 0").run();
} catch {}
try {
  db.prepare("ALTER TABLE comments ADD COLUMN edited_at TEXT").run();
} catch {}
try {
  db.prepare("ALTER TABLE comments ADD COLUMN deleted_by_user INTEGER NOT NULL DEFAULT 0").run();
} catch {}

// Add email verification columns to users if missing
try {
  db.prepare("ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0").run();
} catch {}
try {
  db.prepare("ALTER TABLE users ADD COLUMN email_verification_token TEXT").run();
} catch {}
try {
  db.prepare(
    "ALTER TABLE users ADD COLUMN email_verification_expires_at TEXT"
  ).run();
} catch {}

// Add is_admin column to users if missing
try {
  db.prepare("ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0").run();
} catch {}

// Add notify_new_articles to profiles if missing
try {
  db.prepare("ALTER TABLE profiles ADD COLUMN notify_new_articles INTEGER NOT NULL DEFAULT 1").run();
} catch {}

export default db;
