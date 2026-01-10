
import simpleGit from 'simple-git';
import path from 'path';
import fs from 'fs';
import os from 'os';

/**
 * Git Analysis Service
 * Extracts commit history, churn, and authors for files.
 */

// Initialize git instance for the target directory
const getGit = (rootDir) => simpleGit(rootDir);

export const cloneRepository = async (repoUrl) => {
    // Extract repo name from URL (e.g. https://github.com/owner/repo.git -> repo)
    // Extract repo name and sanitize options
    let repoName = repoUrl.split('/').pop().replace('.git', '');
    // Sanitize for Windows/FS (remove ?, :, /, \, *, ", <, >, |)
    repoName = repoName.replace(/[<>:"/\\|?*]/g, '_');

    const tempDir = path.join(os.tmpdir(), 'codeimpact-repos', repoName);

    console.log(`Cloning ${repoUrl} to ${tempDir}...`);

    if (fs.existsSync(tempDir)) {
        console.log(`Repo ${repoName} already exists. Removing to ensure fresh clean state...`);
        try {
            await deleteWithRetry(tempDir);
        } catch (e) {
            console.error(`Failed to remove existing repo: ${e.message}`);
            // If we can't remove it, we probably can't clone over it either.
            throw new Error(`Could not clean up existing repo at ${tempDir}: ${e.message}`);
        }
    }

    fs.mkdirSync(tempDir, { recursive: true });
    const git = simpleGit();
    try {
        await git.clone(repoUrl, tempDir);
        console.log("Clone success.");
    } catch (e) {
        console.error("Clone failed:", e);
        throw e;
    }
    return tempDir;
};

export const analyzeGitHistory = async (rootDir, graph) => {
    const git = getGit(rootDir);
    const fileStats = {};

    // Helper to initialize stats for a file
    const initStats = (fileId) => ({
        id: fileId,
        commits: 0,
        authors: new Set(),
        lastModified: null,
        bugFixes: 0,
        churn: 0 // Normalized score
    });

    let metadata = {
        branch: 'unknown',
        latestCommit: null
    };

    try {
        // Get metadata
        const branchSummary = await git.branch();
        metadata.branch = branchSummary.current;

        // limit to last 6 months to be relevant?? Or just last 1000 commits
        // git log --name-only --format="%H|%an|%ad|%s"
        const log = await git.log(['--name-only', '--format=%H|%an|%ad|%s', '-n', '200']); // Analyze last 200 commits for speed

        const commits = log.all;
        if (commits.length > 0) {
            metadata.latestCommit = {
                hash: commits[0].hash,
                date: commits[0].date,
                message: commits[0].message,
                author: commits[0].author_name
            };
        }

        console.log(`Analyzing ${commits.length} commits for Git history...`);

        // Optimized approach: Use raw command to get the stream we designed in Prompt 4
        // git log --name-only --format="COMMIT|%H|%an|%s"
        const rawLog = await git.raw(['log', '--name-only', '--format=COMMIT|%H|%an|%s', '-n', '200']);

        const lines = rawLog.split('\n');
        let currentCommit = null;

        lines.forEach(line => {
            if (!line) return;

            if (line.startsWith('COMMIT|')) {
                const parts = line.split('|');
                currentCommit = {
                    hash: parts[1],
                    author: parts[2],
                    message: parts[3],
                    isBugFix: /fix|bug|patch|resolve/i.test(parts[3])
                };
            } else if (currentCommit) {
                // This line is a filename (e.g., "src/server.js")
                // We need to resolve it to absolute path to match our Graph IDs
                // Current graph IDs are absolute paths with forward slashes.

                const relativePath = line.trim();
                let absolutePath = path.resolve(rootDir, relativePath).split(path.sep).join('/');

                // Try to match graph IDs by suffixes if absolute path fails (common git path issue)
                // BUT for now, use exact absolute path

                // Only track files that exist in our graph
                if (graph[absolutePath]) {
                    if (!fileStats[absolutePath]) fileStats[absolutePath] = initStats(absolutePath);

                    const stats = fileStats[absolutePath];
                    stats.commits++;
                    stats.authors.add(currentCommit.author);
                    if (currentCommit.isBugFix) stats.bugFixes++;
                }
            }
        });

        // Post-process scores
        Object.values(fileStats).forEach(stats => {
            // Normalize Churn: 0 to 1 scale. 
            // If > 20 commits in last 200, that's high churn.
            stats.churn = Math.min(1, stats.commits / 20);

            // Normalize Bug Rate
            // If 50% of commits are bugs...
            const bugRate = stats.commits > 0 ? (stats.bugFixes / stats.commits) : 0;
            stats.bugRate = bugRate;
        });

    } catch (e) {
        console.error("Git analysis failed (is this a git repo?):", e.message);
    }

    return { fileStats, metadata };
};

// Helper to robustly delete files on Windows (EBUSY handling)
const deleteWithRetry = async (targetPath, retries = 5, delay = 1000) => {
    for (let i = 0; i < retries; i++) {
        try {
            if (fs.existsSync(targetPath)) {
                fs.rmSync(targetPath, { recursive: true, force: true });
            }
            return; // Success
        } catch (e) {
            if (e.code === 'EBUSY' || e.code === 'EPERM') {
                console.warn(`File lock detected on ${targetPath}. Retrying in ${delay}ms... (${i + 1}/${retries})`);
                await new Promise(res => setTimeout(res, delay));
            } else {
                throw e; // Other error, rethrow
            }
        }
    }
    throw new Error(`Failed to delete ${targetPath} after ${retries} attempts due to file locks.`);
};
