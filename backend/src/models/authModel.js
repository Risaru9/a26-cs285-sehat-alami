import pool from '../config/database.js';

class authModel {
  async getUserByUsername(username) {
    const query = {
      text: `
        SELECT
          id,
          name,
          username,
          password,
          role,
          is_active
        FROM users
        WHERE username = $1
      `,
      values: [username],
    };

    const result = await pool.query(query);
    return result.rows[0];
  }
}

export default new authModel();