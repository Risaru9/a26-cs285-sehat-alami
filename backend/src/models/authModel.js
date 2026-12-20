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

  async createSession(id, userId, expiresAt, passwordHash) {
    // Serialize session issuance with password changes and account deactivation.
    const result=await pool.query(`INSERT INTO auth_sessions(id,user_id,expires_at)
      SELECT $1,u.id,$3 FROM users u WHERE u.id=$2 AND u.password=$4 AND u.is_active=true FOR SHARE`,
    [id,userId,expiresAt,passwordHash]);
    return result.rowCount===1;
  }

  async getActiveSession(id, userId) {
    const { rows } = await pool.query(`
      SELECT u.id,u.name,u.username,u.role,s.expires_at FROM auth_sessions s JOIN users u ON u.id=s.user_id
      WHERE s.id=$1 AND s.user_id=$2 AND s.revoked_at IS NULL AND s.expires_at>now() AND u.is_active=true
    `,[id,userId]);
    return rows[0];
  }

  async revokeSession(id) {
    await pool.query('UPDATE auth_sessions SET revoked_at=now() WHERE id=$1 AND revoked_at IS NULL',[id]);
  }

  async consumeRateLimit(key, seconds) {
    const {rows:[row]}=await pool.query(`
      INSERT INTO auth_rate_limits(key,attempts,expires_at) VALUES($1,1,now()+$2*interval '1 second')
      ON CONFLICT(key) DO UPDATE SET
        attempts=CASE WHEN auth_rate_limits.expires_at<=now() THEN 1 ELSE LEAST(auth_rate_limits.attempts+1,1000) END,
        expires_at=CASE WHEN auth_rate_limits.expires_at<=now() THEN EXCLUDED.expires_at ELSE auth_rate_limits.expires_at END
      RETURNING attempts,GREATEST(1,ceil(extract(epoch FROM expires_at-now())))::int AS retry_after
    `,[key,seconds]);
    return row;
  }

  async clearRateLimit(key) {
    await pool.query('DELETE FROM auth_rate_limits WHERE key=$1',[key]);
  }
}

export default new authModel();
