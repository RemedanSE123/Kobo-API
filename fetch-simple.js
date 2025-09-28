const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const API_URL = "http://localhost:3000/api/fetch-kobo";

async function fetchData() {
    try {
        console.log('\n=== [' + new Date().toISOString() + '] Starting fetch ===');
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000); // 30 second timeout
        
        const res = await fetch(API_URL, {
            signal: controller.signal,
            headers: {
                'User-Agent': 'Kobo-Dashboard/1.0'
            }
        });
        
        clearTimeout(timeoutId);

        console.log('Response status:', res.status);
        console.log('Response OK:', res.ok);
        
        if (!res.ok) {
            const errorText = await res.text();
            throw new Error(`HTTP ${res.status}: ${errorText.substring(0, 200)}`);
        }

        const data = await res.json();
        
        console.log('[' + new Date().toISOString() + '] Success:', {
            success: data.success,
            inserted: data.inserted,
            totalResults: data.totalResults,
            message: data.message
        });
        
        return data;
        
    } catch (err) {
        console.error('[' + new Date().toISOString() + '] ERROR:', {
            name: err.name,
            message: err.message,
            code: err.code
        });
        
        if (err.name === 'AbortError') {
            console.error('Request timeout after 30 seconds');
        }
        
        return null;
    }
}

// Run immediately and then every 30 seconds (more reasonable interval)
console.log('Starting Kobo data fetcher...');
console.log('Target URL:', API_URL);

fetchData();
setInterval(fetchData, 30000);