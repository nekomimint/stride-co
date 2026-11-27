function buildPagination({ basePath, page, totalPages, params = {} }) {
  function pageUrl(n) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    query.set('page', n);
    return `${basePath}?${query.toString()}`;
  }

  const pages = [];
  for (let n = 1; n <= totalPages; n++) {
    pages.push({ number: n, url: pageUrl(n), active: n === page });
  }

  return {
    totalPages,
    prevUrl: page > 1 ? pageUrl(page - 1) : null,
    nextUrl: page < totalPages ? pageUrl(page + 1) : null,
    pages
  };
}

module.exports = { buildPagination };