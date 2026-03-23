// src/models/Article.js
const db = require('../config/database');

class Article {

  // Récupérer tous les articles (avec filtres optionnels)
  static findAll({ categorie, auteur, date } = {}) {
    return new Promise((resolve, reject) => {
      let query = 'SELECT * FROM articles WHERE 1=1';
      const params = [];

      if (categorie) {
        query += ' AND LOWER(categorie) = LOWER(?)';
        params.push(categorie);
      }
      if (auteur) {
        query += ' AND LOWER(auteur) = LOWER(?)';
        params.push(auteur);
      }
      if (date) {
        query += ' AND DATE(date) = DATE(?)';
        params.push(date);
      }

      query += ' ORDER BY createdAt DESC';

      db.all(query, params, (err, rows) => {
        if (err) return reject(err);
        resolve(rows.map(Article._parse));
      });
    });
  }

  // Récupérer un article par ID
  static findById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM articles WHERE id = ?', [id], (err, row) => {
        if (err) return reject(err);
        resolve(row ? Article._parse(row) : null);
      });
    });
  }

  // Créer un article
  static create({ titre, contenu, auteur, categorie, tags = [] }) {
    return new Promise((resolve, reject) => {
      const tagsJson = JSON.stringify(Array.isArray(tags) ? tags : [tags]);
      const now = new Date().toISOString();

      db.run(
        `INSERT INTO articles (titre, contenu, auteur, categorie, tags, date, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [titre, contenu, auteur, categorie, tagsJson, now, now, now],
        function (err) {
          if (err) return reject(err);
          Article.findById(this.lastID).then(resolve).catch(reject);
        }
      );
    });
  }

  // Modifier un article
  static update(id, { titre, contenu, categorie, tags }) {
    return new Promise((resolve, reject) => {
      const now = new Date().toISOString();
      const tagsJson = tags !== undefined ? JSON.stringify(Array.isArray(tags) ? tags : [tags]) : undefined;

      const fields = [];
      const params = [];

      if (titre !== undefined)    { fields.push('titre = ?');     params.push(titre); }
      if (contenu !== undefined)  { fields.push('contenu = ?');   params.push(contenu); }
      if (categorie !== undefined){ fields.push('categorie = ?'); params.push(categorie); }
      if (tagsJson !== undefined) { fields.push('tags = ?');      params.push(tagsJson); }
      fields.push('updatedAt = ?');
      params.push(now);
      params.push(id);

      db.run(
        `UPDATE articles SET ${fields.join(', ')} WHERE id = ?`,
        params,
        function (err) {
          if (err) return reject(err);
          if (this.changes === 0) return resolve(null);
          Article.findById(id).then(resolve).catch(reject);
        }
      );
    });
  }

  // Supprimer un article
  static delete(id) {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM articles WHERE id = ?', [id], function (err) {
        if (err) return reject(err);
        resolve(this.changes > 0);
      });
    });
  }

  // Rechercher dans titre et contenu
  static search(query) {
    return new Promise((resolve, reject) => {
      const like = `%${query}%`;
      db.all(
        `SELECT * FROM articles
         WHERE titre LIKE ? OR contenu LIKE ?
         ORDER BY createdAt DESC`,
        [like, like],
        (err, rows) => {
          if (err) return reject(err);
          resolve(rows.map(Article._parse));
        }
      );
    });
  }

  // Récupérer par catégorie et date (endpoint supplémentaire)
  static findByCategorieAndDate(categorie, date) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM articles
         WHERE LOWER(categorie) = LOWER(?) AND DATE(date) = DATE(?)
         ORDER BY createdAt DESC`,
        [categorie, date],
        (err, rows) => {
          if (err) return reject(err);
          resolve(rows.map(Article._parse));
        }
      );
    });
  }

  // Désérialiser les tags JSON
  static _parse(row) {
    try {
      row.tags = JSON.parse(row.tags || '[]');
    } catch {
      row.tags = [];
    }
    return row;
  }
}

module.exports = Article;
