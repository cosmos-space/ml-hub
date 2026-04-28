#!/bin/bash
DB="/home/ivy-deb/Desktop/apps/machine-learning-hub/db.sqlite"

echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('1', 'Introduction to Machine Learning', 'intro-to-ml', 'Machine learning basics...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('2', 'Supervised vs Unsupervised', 'supervised-unsupervised', 'Comparison guide...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('3', 'What is a Dataset?', 'what-is-dataset', 'Dataset explanation...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('4', 'Train Validation Test Splits', 'train-test-split', 'Data splitting guide...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('5', 'Linear Regression Basics', 'linear-regression', 'Linear regression explained...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('6', 'Classification vs Regression', 'classification-regression', 'Key differences...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('7', 'Understanding Loss Functions', 'loss-functions', 'Loss metrics explained...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('8', 'Gradient Descent Explained', 'gradient-descent', 'Optimization guide...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('9', 'Overfitting and Underfitting', 'overfitting', 'Avoiding overfitting...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('10', 'Regularization Techniques', 'regularization', 'L1 L2 regularization...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('11', 'Neural Networks Overview', 'neural-networks', 'Neural network basics...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('12', 'Activation Functions', 'activation-functions', 'ReLU Sigmoid Tanh...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('13', 'Mini-batch Training', 'mini-batch', 'Batch training guide...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('14', 'Classification Metrics', 'classification-metrics', 'Precision Recall F1...', 0, datetime('now'));" | sqlite3 $DB
echo "INSERT OR IGNORE INTO articles (id, title, slug, content, views, created_at) VALUES ('15', 'Regression Metrics', 'regression-metrics', 'MAE MSE R2...', 0, datetime('now'));" | sqlite3 $DB

echo "SELECT COUNT(*) FROM articles;" | sqlite3 $DB
