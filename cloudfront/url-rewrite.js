function handler(event) {
    var request = event.request;
    var uri = request.uri;

    // Keep the root URL mapped to the S3 default root object.
    if (uri === '/') {
        return request;
    }

    // Redirect legacy .html URLs to clean URLs.
    if (uri.toLowerCase().slice(-5) === '.html') {
        var cleanUri = uri.slice(0, -5);

        if (cleanUri === '/index') {
            cleanUri = '/';
        }

        return {
            statusCode: 301,
            statusDescription: 'Moved Permanently',
            headers: {
                location: {
                    value: cleanUri
                },
                'cache-control': {
                    value: 'max-age=31536000'
                }
            }
        };
    }

    // Leave directories, assets, and extension-based files unchanged.
    if (uri.slice(-1) === '/' || uri.lastIndexOf('/') < uri.length - 1 && uri.slice(uri.lastIndexOf('/') + 1).indexOf('.') !== -1) {
        return request;
    }

    // Resolve clean page URLs against the existing root-level S3 objects.
    request.uri = uri + '.html';
    return request;
}
