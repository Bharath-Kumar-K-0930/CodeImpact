import express from 'express';
import multer from 'multer';
import AdmZip from 'adm-zip';
import path from 'path';
import fs from 'fs';
import os from 'os';

const router = express.Router();
const upload = multer({ dest: os.tmpdir() }); // Upload to system temp first

router.post('/', upload.single('projectZip'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded.' });
        }

        const zipPath = req.file.path;
        console.log(`Received upload: ${zipPath}`);

        const extractDir = path.join(os.tmpdir(), 'codeimpact-uploads', `upload-${Date.now()}`);

        // Ensure dir exists
        if (!fs.existsSync(extractDir)) {
            fs.mkdirSync(extractDir, { recursive: true });
        }

        const zip = new AdmZip(zipPath);
        zip.extractAllTo(extractDir, true);

        console.log(`Extracted to: ${extractDir}`);

        // Cleanup zip file
        fs.unlinkSync(zipPath);

        res.json({
            status: 'success',
            path: extractDir,
            message: 'Project uploaded and extracted successfully.'
        });

    } catch (e) {
        console.error("Upload failed:", e);
        res.status(500).json({ error: e.message });
    }
});

export default router;
