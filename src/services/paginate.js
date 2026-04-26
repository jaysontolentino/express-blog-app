/**
 * Returns { rows, pagination } for any SQL query.
 * @param {Pool}   db        - mysql2 pool
 * @param {string} countSql  - SELECT COUNT(*) AS total FROM ...
 * @param {string} dataSql   - full SELECT with LIMIT ? OFFSET ?
 * @param {Array}  params    - shared params for both queries (without limit/offset)
 * @param {Object} options   - { page, perPage }
 */
async function paginate(
  db,
  { countSql, dataSql, params = [], page = 1, perPage = 10 },
) {
  page = Math.max(1, parseInt(page) || 1);
  perPage = Math.min(100, Math.max(1, parseInt(perPage) || 10));
  const offset = (page - 1) * perPage;

  const [[{ total }]] = await db.execute(countSql, params);
  const [rows] = await db.execute(
    dataSql,
    [...params, perPage, offset].map((p) => p.toString()),
  );

  const totalPages = Math.ceil(total / perPage);

  return {
    rows,
    pagination: {
      total,
      page,
      perPage,
      totalPages,
      hasPrev: page > 1,
      hasNext: page < totalPages,
      prevPage: page - 1,
      nextPage: page + 1,
    },
  };
}

module.exports = paginate;
