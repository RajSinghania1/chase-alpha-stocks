const GITHUB_REPO = 'RajSinghania1/chase-alpha-stocks';
const GITHUB_FILE_PATH = 'stocks.md';
const GITHUB_TOKEN = ''; // Leave empty for public repos

async function fetchStockData() {
    const loadingEl = document.getElementById('loading');
    const errorEl = document.getElementById('error');
    const mainContent = document.getElementById('main-content');

    try {
        const headers = {};
        if (GITHUB_TOKEN) {
            headers['Authorization'] = `token ${GITHUB_TOKEN}`;
        }

        const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${GITHUB_FILE_PATH}`, {
            headers: headers
        });

        if (!response.ok) {
            throw new Error('Failed to fetch stock data');
        }

        const data = await response.json();
        const content = atob(data.content);

        const stocks = parseMarkdownContent(content);

        if (stocks.length > 0) {
            displayTodaysPick(stocks[0]);
            displayHistory(stocks.slice(1, 6));

            loadingEl.style.display = 'none';
            mainContent.style.display = 'block';
        } else {
            throw new Error('No stock recommendations found');
        }

    } catch (error) {
        console.error('Error fetching stock data:', error);
        loadingEl.style.display = 'none';
        errorEl.style.display = 'block';

        // Show fallback data
        const fallbackStock = getFallbackStock();
        displayTodaysPick(fallbackStock);
        displayHistory([]);
        mainContent.style.display = 'block';
        errorEl.style.display = 'none';
    }
}

function parseMarkdownContent(content) {
    const lines = content.split('\n');
    const stocks = [];
    let currentStock = null;
    let inAnalysisSection = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmedLine = line.trim();

        // Check for new stock entry (heading with number)
        if (trimmedLine.match(/^#{1,3}\s+\d+/)) {
            if (currentStock && currentStock.name) {
                stocks.push(currentStock);
            }

            currentStock = {
                date: extractDate(trimmedLine) || new Date().toLocaleDateString('en-IN'),
                name: '',
                ticker: '',
                chartImage: '',
                price: '',
                target: '',
                stoploss: '',
                quantity: '',
                analysis: []
            };
            inAnalysisSection = false;
        } else if (currentStock) {
            // Parse stock details
            if (trimmedLine.toLowerCase().includes('name:')) {
                currentStock.name = trimmedLine.replace(/\*\*name:\*\*|name:/i, '').trim();
            }
            else if (trimmedLine.toLowerCase().includes('ticker:') || trimmedLine.toLowerCase().includes('symbol:')) {
                currentStock.ticker = trimmedLine.replace(/\*\*ticker:\*\*|\*\*symbol:\*\*|ticker:|symbol:/i, '').trim();
            }
            else if (trimmedLine.toLowerCase().includes('chart:') || trimmedLine.toLowerCase().includes('image:')) {
                const imageUrl = trimmedLine.replace(/\*\*chart:\*\*|\*\*image:\*\*|chart:|image:/i, '').trim();
                currentStock.chartImage = imageUrl.replace(/[[\]()]/g, '').trim();
            }
            else if (trimmedLine.match(/!\[.*?\]\((.*?)\)/)) {
                const match = trimmedLine.match(/!\[.*?\]\((.*?)\)/);
                currentStock.chartImage = match[1];
            }
            else if (trimmedLine.toLowerCase().includes('price:') || trimmedLine.toLowerCase().includes('buy below:')) {
                currentStock.price = trimmedLine.replace(/\*\*price:\*\*|\*\*buy below:\*\*|price:|buy below:/i, '').trim();
            }
            else if (trimmedLine.toLowerCase().includes('target:')) {
                currentStock.target = trimmedLine.replace(/\*\*target:\*\*|target:/i, '').trim();
            }
            else if (trimmedLine.toLowerCase().includes('stop loss:') || trimmedLine.toLowerCase().includes('stoploss:')) {
                currentStock.stoploss = trimmedLine.replace(/\*\*stop loss:\*\*|\*\*stoploss:\*\*|stop loss:|stoploss:/i, '').trim();
            }
            else if (trimmedLine.toLowerCase().includes('quantity:') || trimmedLine.toLowerCase().includes('required qty:')) {
                currentStock.quantity = trimmedLine.replace(/\*\*quantity:\*\*|\*\*required qty:\*\*|quantity:|required qty:/i, '').trim();
            }
            else if (trimmedLine.toLowerCase().includes('research') || trimmedLine.toLowerCase().includes('analysis')) {
                inAnalysisSection = true;
            }
            else if (inAnalysisSection && trimmedLine.startsWith('-')) {
                currentStock.analysis.push(trimmedLine.substring(1).trim());
            }
            else if (inAnalysisSection && trimmedLine.match(/^\d+\./)) {
                currentStock.analysis.push(trimmedLine.replace(/^\d+\./, '').trim());
            }
        }
    }

    if (currentStock && currentStock.name) {
        stocks.push(currentStock);
    }

    return stocks;
}

function getFallbackStock() {
    return {
        date: new Date().toLocaleDateString('en-IN'),
        name: 'RELIANCE',
        ticker: 'RELIANCE',
        chartImage: 'https://via.placeholder.com/800x400/0A2E5D/ffffff?text=Technical+Chart',
        price: '₹2,450',
        target: '₹2,650 → ₹2,800',
        stoploss: '₹2,350',
        quantity: '100-200',
        analysis: [
            'Strong momentum in retail and telecom segments',
            'Jio platforms showing consistent growth with 450M+ subscribers',
            'Green energy initiatives gaining traction',
            'Technical breakout above 50-day moving average',
            'FII buying increased in recent sessions'
        ]
    };
}

function extractDate(text) {
    const datePatterns = [
        /(\d{1,2}\/\d{1,2}\/\d{4})/,
        /(\d{4}-\d{2}-\d{2})/,
        /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}/i,
        /(\d{1,2}-\d{1,2}-\d{4})/
    ];

    for (const pattern of datePatterns) {
        const match = text.match(pattern);
        if (match) {
            return match[1];
        }
    }
    return new Date().toLocaleDateString('en-IN');
}

function displayTodaysPick(stock) {
    // Update date
    document.getElementById('date-label').textContent = `Date: ${stock.date}`;

    // Update chart
    const chartImage = document.getElementById('chart-image');
    if (stock.chartImage) {
        chartImage.src = stock.chartImage;
        chartImage.style.display = 'block';
    } else {
        chartImage.src = 'https://via.placeholder.com/800x400/0A2E5D/ffffff?text=Technical+Chart';
    }

    // Update table data
    document.getElementById('stock-name').textContent = stock.name || '-';
    document.getElementById('stock-ticker').textContent = stock.ticker || '-';
    document.getElementById('stock-price').textContent = stock.price || '-';
    document.getElementById('stock-target').textContent = stock.target || '-';
    document.getElementById('stock-stoploss').textContent = stock.stoploss || '-';
    document.getElementById('stock-quantity').textContent = stock.quantity || '100-500';

    // Update analysis
    const analysisContent = document.getElementById('analysis-content');
    if (stock.analysis && stock.analysis.length > 0) {
        const analysisList = stock.analysis.map(point => `<li>${point}</li>`).join('');
        analysisContent.innerHTML = `
            <p>${stock.name} demonstrates strong momentum with significant institutional interest.
            Technical and fundamental indicators point towards a bullish trend in the short to medium term.</p>
            <ul>${analysisList}</ul>
            <p>Investors are advised to monitor market movements closely and join our Telegram or WhatsApp group for real-time alerts.</p>
        `;
    } else {
        analysisContent.innerHTML = `
            <p>${stock.name} demonstrates strong momentum. Technical and fundamental indicators point towards a bullish trend.
            Investors are advised to monitor market movements closely and join our Telegram or WhatsApp group for real-time alerts.</p>
        `;
    }
}

function displayHistory(stocks) {
    const historyList = document.getElementById('history-list');

    if (!stocks || stocks.length === 0) {
        historyList.innerHTML = '<p style="color:#666;">No previous recommendations available</p>';
        return;
    }

    historyList.innerHTML = stocks.map(stock => `
        <div class="history-item">
            <strong>${stock.ticker}</strong> - ${stock.name}<br>
            <span style="color:#666; font-size:0.85em;">
                ${stock.date} | Entry: ${stock.price} | Target: ${stock.target}
            </span>
        </div>
    `).join('');
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', fetchStockData);