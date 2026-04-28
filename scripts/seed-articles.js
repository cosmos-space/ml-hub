const db = require("../lib/db");
const crypto = require("crypto");

function createArticle(title, content) {
  const id = crypto.randomUUID();
  const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slug = slugBase + "-" + id.slice(0, 6);
  const created_at = new Date().toISOString();
  const views = 0;

  db.prepare(
    "INSERT INTO articles (id, title, slug, content, views, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, title, slug, content, views, created_at);

  console.log("✅ Inserted article: " + title + " -> " + slug);
}

function main() {
  const articles = [
    { title: "Introduction to Machine Learning", content: "This article gives a basic overview of what machine learning is." },
    { title: "Supervised vs Unsupervised Learning", content: "We compare supervised and unsupervised learning at a high level." },
    { title: "What is a Dataset?", content: "A dataset is a collection of examples used to train models." },
    { title: "Train, Validation, and Test Splits", content: "Splitting data into train, validation, and test sets." },
    { title: "Linear Regression Basics", content: "Linear regression predicts a numeric value by fitting a line to data." },
    { title: "Classification vs Regression", content: "Classification predicts categories, regression predicts numbers." },
    { title: "Understanding Loss Functions", content: "Loss functions measure how well a model performs." },
    { title: "Gradient Descent in Plain English", content: "Gradient descent improves model parameters step by step." },
    { title: "Overfitting and Underfitting", content: "Overfitting memorizes training data, underfitting is too simple." },
    { title: "Regularization Basics", content: "Regularization prevents overfitting by adding penalties." },
    { title: "What is a Neural Network?", content: "Neural networks have layers of simple units called neurons." },
    { title: "Activation Functions Overview", content: "Activation functions add non-linearity to neural networks." },
    { title: "Mini-batch Training", content: "Mini-batch training uses small subsets of data for updates." },
    { title: "Evaluation Metrics for Classification", content: "Metrics include accuracy, precision, recall, and F1." },
    { title: "Evaluation Metrics for Regression", content: "Metrics include MAE, MSE, and R-squared." }
  ];

  console.log("\n📚 Starting to seed 15 articles...\n");
  for (const a of articles) {
    createArticle(a.title, a.content);
  }
  console.log("\n✨ Seeding complete! 15 articles added.\n");
}

main();
