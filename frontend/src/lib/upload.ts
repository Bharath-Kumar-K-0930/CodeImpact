import JSZip from 'jszip';

// Helper to zip and upload a folder structure
export const uploadProjectFolder = async (files: FileList): Promise<{ status: 'success' | 'error', path?: string, error?: string }> => {
    const zip = new JSZip();
    let fileCount = 0;

    // Filter and add files to zip
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const path = file.webkitRelativePath || file.name;

        // Skip heavy/irrelevant folders
        if (path.includes('node_modules') || path.includes('dist') || path.includes('build') || path.includes('.next')) {
            continue;
        }

        zip.file(path, file);
        fileCount++;
    }

    if (fileCount === 0) {
        return { status: 'error', error: 'No valid source files found (skipped node_modules).' };
    }

    try {
        const blob = await zip.generateAsync({ type: 'blob' });
        const formData = new FormData();
        formData.append('projectZip', blob, 'project.zip');

        const res = await fetch('http://localhost:4000/api/upload', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();

        if (data.status === 'success') {
            return { status: 'success', path: data.path };
        } else {
            return { status: 'error', error: data.error }; // return error from backend
        }
    } catch (err: any) {
        return { status: 'error', error: err.message };
    }
};

// Helper to upload a pre-existing zip file
export const uploadZipFile = async (file: File): Promise<{ status: 'success' | 'error', path?: string, error?: string }> => {
    try {
        const formData = new FormData();
        formData.append('projectZip', file);

        const res = await fetch('http://localhost:4000/api/upload', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();

        if (data.status === 'success') {
            return { status: 'success', path: data.path };
        } else {
            return { status: 'error', error: data.error };
        }
    } catch (err: any) {
        return { status: 'error', error: err.message };
    }
};
