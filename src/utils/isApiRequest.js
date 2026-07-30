const isApiRequest = (req) => {
    return (
        req.xhr ||
        req.headers['sec-fetch-mode'] === 'cors' ||
        req.headers.accept?.includes('application/json') ||
        req.headers.accept === '*/*' ||
        req.headers.referer?.includes('/api-docs') ||
        req.headers.authorization ||
        req.path.startsWith('/api') ||
        req.path.startsWith('/categories') ||
        req.path.startsWith('/admin') ||
        req.path.startsWith('/products') ||
        req.path.startsWith('/cart') ||
        req.path.startsWith('/checkout')
    );
};

module.exports = isApiRequest;