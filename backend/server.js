import express from 'express';

const app = express();
app.get('/api/v1/health', (req, res) => res.json({ success: true }));
app.listen(process.env.PORT || 5000, () => console.log('SwiftParcel API listening'));
