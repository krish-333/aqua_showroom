import http from 'node:http';
import {readFile} from 'node:fs/promises';
import products from './api/products.js';
import orders from './api/orders.js';

http.createServer(async (req, res) => {
  res.status = status => {
    res.statusCode = status;
    return res;
  };
  res.json = value => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(value));
  };

  try {
    const {pathname} = new URL(req.url, 'http://localhost');
    if (pathname === '/api/products') return products(req, res);
    if (pathname === '/api/orders') {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 16000) return res.status(413).json({error:'Request too large'});
      }
      req.body = body;
      return await orders(req, res);
    }

    const isPage = pathname === '/' || pathname === '/index.html';
    const isModel = /^\/models\/[a-z0-9-]+\.glb$/.test(pathname);
    const isVendor = /^\/vendor\/(three\.min|GLTFLoader|meshopt_decoder)\.js$/.test(pathname);
    const isTour = /^\/tour\/[a-z0-9-]+\.webp$/.test(pathname);
    if (!isPage && !isModel && !isVendor && !isTour) return res.status(404).json({error:'Not found'});
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return res.status(405).json({error:'Method not allowed'});
    }

    const path = isPage ? '/index.html' : pathname;
    const content = await readFile(new URL('./public' + path, import.meta.url));
    res.setHeader('Content-Type', isPage ? 'text/html; charset=utf-8' : isVendor ? 'text/javascript; charset=utf-8' : isTour ? 'image/webp' : 'model/gltf-binary');
    res.setHeader('Content-Length', content.length);
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch (error) {
    if (error.code === 'ENOENT') return res.status(404).json({error:'Not found'});
    res.status(500).json({error:'Server error'});
  }
}).listen(3000, () => console.log('http://localhost:3000'));
