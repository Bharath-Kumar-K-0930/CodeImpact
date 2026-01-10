export const fetchAnalysis = async (
    params: { path?: string, repo?: string } = {},
    onProgress?: (event: any) => void
) => {
    const query = new URLSearchParams();
    if (params.path) query.append('path', params.path);
    if (params.repo) query.append('repo', params.repo);

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    console.log("[CodeImpact] Using API URL:", baseUrl); // Debug log
    const url = `${baseUrl}/api/analyze?${query.toString()}`;

    try {
        const response = await fetch(url);

        if (!response.ok || !response.body) {
            throw new Error("Failed to connect to analysis stream");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const parts = buffer.split('\n\n');
            buffer = parts.pop() || ''; // Keep incomplete part

            for (const part of parts) {
                if (part.startsWith('data: ')) {
                    const jsonStr = part.slice(6);
                    try {
                        const event = JSON.parse(jsonStr);
                        if (onProgress) onProgress(event);
                        if (event.type === 'complete') return event;
                        if (event.type === 'error') throw new Error(event.message);
                    } catch (e) {
                        console.error("Error parsing SSE event", e);
                    }
                }
            }
        }
    } catch (error) {
        console.error(error);
        if (onProgress) onProgress({ type: 'error', message: String(error) });
        return null;
    }
};
