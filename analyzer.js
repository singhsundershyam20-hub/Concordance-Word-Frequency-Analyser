const STOP_WORDS = new Set([
    'the', 'a', 'an', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'by', 'from',
    'to', 'in', 'of', 'with', 'about', 'against', 'between', 'into', 'through',
    'during', 'before', 'after', 'above', 'below', 'up', 'down', 'out', 'off',
    'over', 'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when',
    'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most',
    'other', 'some', 'such', 'no', 'not', 'only', 'own', 'same', 'so', 'than',
    'too', 'very', 's', 't', 'can', 'will', 'just', 'don', 'should', 'now',
    'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', "you're",
    "you've", "you'll", "you'd", 'your', 'yours', 'yourself', 'yourselves', 'he',
    'him', 'his', 'himself', 'she', "she's", 'her', 'hers', 'herself', 'it', "it's",
    'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves', 'what', 'which',
    'who', 'whom', 'this', 'that', "that'll", 'these', 'those', 'am', 'is', 'are',
    'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does',
    'did', 'doing', 'would', 'could', 'ought', "i'm", "he's",
    "we're", "they're", "i've", "we've", "they've",
    "i'd", "he'd", "she'd", "we'd", "they'd", "i'll",
    "he'll", "she'll", "we'll", "they'll", "isn't", "aren't", "wasn't", "weren't",
    "hasn't", "haven't", "hadn't", "doesn't", "don't", "didn't", "won't", "wouldn't",
    "shan't", "shouldn't", "can't", "cannot", "couldn't", "mustn't", "let's", "that's",
    "who's", "what's", "here's", "there's", "when's", "where's", "why's", "how's"
]);

function analyzeText(text, caseSensitive, ignoreStopWords) {
    if (!text.trim()) {
        return {
            totalWords: 0,
            uniqueWords: 0,
            totalCharsWithSpaces: 0,
            totalCharsNoSpaces: 0,
            totalSentences: 0,
            avgWordLength: 0,
            readingTimeMin: 0,
            longestWord: '',
            shortestWord: '',
            wordFrequencies: [],
            charFrequencies: []
        };
    }

    const charCountWithSpaces = text.length;
    const charCountNoSpaces = text.replace(/[\s\r\n]+/g, '').length;

    let sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0);
    const sentenceCount = sentences.length > 0 ? sentences.length : 1;

    // Match words (letters, numbers, and apostrophes)
    const wordsRaw = text.match(/\b[a-zA-Z0-9']+\b/g) || [];
    const totalWordsCount = wordsRaw.length;

    const processedWords = [];
    for (let w of wordsRaw) {
        let wClean = w.replace(/^'+|'+$/g, ''); // strip outer apostrophes
        if (!wClean) continue;

        let wNormalized = caseSensitive ? wClean : wClean.toLowerCase();

        if (ignoreStopWords) {
            const compWord = wNormalized.toLowerCase();
            if (STOP_WORDS.has(compWord)) {
                continue;
            }
        }
        processedWords.push(wNormalized);
    }

    const wordCounts = {};
    let totalWordLength = 0;
    let longestWord = '';
    let shortestWord = '';

    for (let w of processedWords) {
        wordCounts[w] = (wordCounts[w] || 0) + 1;
        totalWordLength += w.length;

        if (!longestWord || w.length > longestWord.length) longestWord = w;
        if (!shortestWord || w.length < shortestWord.length) shortestWord = w;
    }

    const uniqueWordsCount = Object.keys(wordCounts).length;
    const avgWordLen = processedWords.length > 0 ? (totalWordLength / processedWords.length).toFixed(1) : 0;

    const wordFreqSorted = Object.entries(wordCounts)
        .map(([word, count]) => ({
            word,
            count,
            percentage: totalWordsCount > 0 ? ((count / totalWordsCount) * 100).toFixed(2) : 0
        }))
        .sort((a, b) => b.count - a.count);

    const charsOnly = text.match(/[a-zA-Z0-9]/g) || [];
    const totalCharsOnly = charsOnly.length;
    const charCounts = {};

    for (let c of charsOnly) {
        const charLower = c.toLowerCase();
        charCounts[charLower] = (charCounts[charLower] || 0) + 1;
    }

    const charFreqSorted = Object.entries(charCounts)
        .map(([char, count]) => ({
            char,
            count,
            percentage: totalCharsOnly > 0 ? ((count / totalCharsOnly) * 100).toFixed(2) : 0
        }))
        .sort((a, b) => b.count - a.count);

    const readingTimeMin = (totalWordsCount / 200).toFixed(1);

    return {
        totalWords: totalWordsCount,
        uniqueWords: uniqueWordsCount,
        totalCharsWithSpaces: charCountWithSpaces,
        totalCharsNoSpaces: charCountNoSpaces,
        totalSentences: sentenceCount,
        avgWordLength: avgWordLen,
        readingTimeMin: readingTimeMin,
        longestWord: longestWord,
        shortestWord: shortestWord,
        wordFrequencies: wordFreqSorted,
        charFrequencies: charFreqSorted
    };
}
