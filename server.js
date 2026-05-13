const express  = require('express');
const fetch    = require('node-fetch');
const cors     = require('cors');
const multer   = require('multer');
const FormData = require('form-data');
const path     = require('path');

const app    = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());

app.use(express.static(path.join(__dirname)));

app.post('/scan', upload.single('file'), async (req, res) => {
    try {
        const apiKey = req.headers['x-apikey'];

        if (!apiKey) return res.status(400).json({ error: 'Missing x-apikey header' });
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

const form = new FormData();
        form.append('file', req.file.buffer, req.file.originalname);

        const vtResponse = await fetch('https://www.virustotal.com/api/v3/files', {
            method:  'POST',
            headers: { 'x-apikey': apiKey, ...form.getHeaders() },
            body:    form
        });

        const data = await vtResponse.json();

        if (!vtResponse.ok) {
            return res.status(vtResponse.status).json(data);
        }

        res.json(data);

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/analysis/:id', async (req, res) => {
    try {
        const apiKey     = req.headers['x-apikey'];
        const analysisId = req.params.id;

        if (!apiKey) return res.status(400).json({ error: 'Missing x-apikey header' });

        const vtResponse = await fetch(
            `https://www.virustotal.com/api/v3/analyses/${analysisId}`,
            { headers: { 'x-apikey': apiKey } }
        );

        const data = await vtResponse.json();

        if (!vtResponse.ok) {
            return res.status(vtResponse.status).json(data);
        }

        res.json(data);

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(3000, () => console.log('✅ Proxy running on http://localhost:3000'));