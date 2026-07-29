const isApiRequest = (req) => {
    return (
        req.xhr ||
        req.headers['sec-fetch-mode'] === 'cors' ||
        req.headers.accept?.includes('application/json') ||
        req.headers.accept === '*/*' ||
        req.path.startsWith('/api') ||
        req.headers.referer?.includes('/api-docs')
    );
};

module.exports = isApiRequest;