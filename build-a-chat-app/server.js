import http from 'http';
import fs from 'fs';
import { WebSocketServer } from 'ws';

const PORT = 3001;

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];

  if (urlPath === '/' || urlPath === '/index.html') {
    fs.readFile(new URL('./public/index.html', import.meta.url), (err, data) => {
      if (err) {
        res.writeHead(500);
        return res.end('Error loading index.html');
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
  } else if (urlPath === '/script.js') {
    fs.readFile(new URL('./public/script.js', import.meta.url), (err, data) => {
      if (err) {
        res.writeHead(500);
        return res.end('Error loading script.js');
      }
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(data);
    });
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

const wss = new WebSocketServer({ server });

function broadcast(payload) {
  const message = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(message);
    }
  });
}

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const username = url.searchParams.get('username')?.trim() || 'Anonymous';

  broadcast({
    type: 'system',
    text: `${username} joined the chat`
  });

  ws.on('message', (rawData) => {
    try {
      const parsed = JSON.parse(rawData.toString());
      if (parsed && typeof parsed.text === 'string' && parsed.text.trim()) {
        broadcast({
          type: 'chat',
          username: (parsed.username || username).trim() || 'Anonymous',
          text: parsed.text.trim()
        });
      }
    } catch {
      // ignore malformed JSON
    }
  });

  ws.on('close', () => {
    broadcast({
      type: 'system',
      text: `${username} left the chat`
    });
  });
});

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});