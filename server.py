import http.server
import socketserver
import json
import re
import os
import urllib.parse
from collections import Counter

PORT = 8000
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

# Standard list of common English stop words
STOP_WORDS = {
    'the', 'a', 'an', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'by', 'from',
    'to', 'in', 'of', 'for', 'with', 'about', 'against', 'between', 'into', 'through',
    'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down', 'in',
    'out', 'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once', 'here',
    'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more',
    'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so',
    'than', 'too', 'very', 's', 't', 'can', 'will', 'just', 'don', 'should', 'now',
    'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', "you're",
    "you've", "you'll", "you'd", 'your', 'yours', 'yourself', 'yourselves', 'he',
    'him', 'his', 'himself', 'she', "she's", 'her', 'hers', 'herself', 'it', "it's",
    'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves', 'what', 'which',
    'who', 'whom', 'this', 'that', "that'll", 'these', 'those', 'am', 'is', 'are',
    'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does',
    'did', 'doing', 'would', 'should', 'could', 'ought', 'i\'m', 'you\'re', 'he\'s',
    'she\'s', 'it\'s', 'we\'re', 'they\'re', 'i\'ve', 'you\'ve', 'we\'ve', 'they\'ve',
    'i\'d', 'you\'d', 'he\'d', 'she\'d', 'we\'d', 'they\'d', 'i\'ll', 'you\'ll',
    'he\'ll', 'she\'ll', 'we\'ll', 'they\'ll', 'isn\'t', 'aren\'t', 'wasn\'t', 'weren\'t',
    'hasn\'t', 'haven\'t', 'hadn\'t', 'doesn\'t', 'don\'t', 'didn\'t', 'won\'t', 'wouldn\'t',
    'shan\'t', 'shouldn\'t', 'can\'t', 'cannot', 'couldn\'t', 'mustn\'t', 'let\'s', 'that\'s',
    'who\'s', 'what\'s', 'here\'s', 'there\'s', 'when\'s', 'where\'s', 'why\'s', 'how\'s'
}

class AnalyserHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def do_POST(self):
        if self.path == '/api/analyze':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                params = json.loads(post_data.decode('utf-8'))
                text = params.get('text', '')
                case_sensitive = params.get('caseSensitive', False)
                ignore_stop_words = params.get('ignoreStopWords', True)
                
                # Perform the analysis
                result = self.analyze_text(text, case_sensitive, ignore_stop_words)
                
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps(result).encode('utf-8'))
            except Exception as e:
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({'error': str(e)}).encode('utf-8'))
        else:
            self.send_response(404)
            self.end_headers()

    def do_OPTIONS(self):
        # Handle CORS preflight request
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def analyze_text(self, text, case_sensitive, ignore_stop_words):
        if not text.strip():
            return {
                'totalWords': 0,
                'uniqueWords': 0,
                'totalCharsWithSpaces': 0,
                'totalCharsNoSpaces': 0,
                'totalSentences': 0,
                'avgWordLength': 0,
                'readingTimeMin': 0,
                'longestWord': '',
                'shortestWord': '',
                'wordFrequencies': [],
                'charFrequencies': []
            }

        # General counts
        char_count_with_spaces = len(text)
        char_count_no_spaces = len(text.replace(' ', '').replace('\n', '').replace('\r', ''))
        
        # Sentence count (approximation using punctuation regex)
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        sentence_count = len(sentences) if sentences else 1

        # Tokenize words. Allow letters, numbers, and contractions like don't or user's
        words_raw = re.findall(r"\b[a-zA-Z0-9']+\b", text)
        
        total_words_count = len(words_raw)
        
        # Word processing based on config
        processed_words = []
        for w in words_raw:
            # Strip outer apostrophes from words like 'hello'
            w_clean = w.strip("'")
            if not w_clean:
                continue
            
            w_normalized = w_clean if case_sensitive else w_clean.lower()
            
            if ignore_stop_words:
                comp_word = w_normalized.lower()
                if comp_word in STOP_WORDS:
                    continue
            
            processed_words.append(w_normalized)

        # Word frequencies
        word_counts = Counter(processed_words)
        unique_words_count = len(word_counts)
        
        # Average word length
        avg_word_len = round(sum(len(w) for w in processed_words) / len(processed_words), 1) if processed_words else 0
        
        # Longest & Shortest Word
        longest_word = max(processed_words, key=len, default='')
        shortest_word = min(processed_words, key=len, default='')
        
        # Sorted Word frequencies array
        word_freq_sorted = []
        for word, count in word_counts.most_common():
            percentage = round((count / total_words_count) * 100, 2) if total_words_count > 0 else 0
            word_freq_sorted.append({
                'word': word,
                'count': count,
                'percentage': percentage
            })
            
        # Character frequencies (only alphanumeric characters)
        chars_only = [c.lower() for c in text if c.isalnum()]
        char_counts = Counter(chars_only)
        total_chars_only = len(chars_only)
        
        char_freq_sorted = []
        for char, count in char_counts.most_common():
            percentage = round((count / total_chars_only) * 100, 2) if total_chars_only > 0 else 0
            char_freq_sorted.append({
                'char': char,
                'count': count,
                'percentage': percentage
            })

        # Reading time (Average adult reading speed is ~200 words per minute)
        reading_time_min = round(total_words_count / 200, 1)

        return {
            'totalWords': total_words_count,
            'uniqueWords': unique_words_count,
            'totalCharsWithSpaces': char_count_with_spaces,
            'totalCharsNoSpaces': char_count_no_spaces,
            'totalSentences': sentence_count,
            'avgWordLength': avg_word_len,
            'readingTimeMin': reading_time_min,
            'longestWord': longest_word,
            'shortestWord': shortest_word,
            'wordFrequencies': word_freq_sorted,
            'charFrequencies': char_freq_sorted
        }

if __name__ == '__main__':
    import socket
    # Bind to 0.0.0.0 to allow access from other devices on the LAN
    server_address = ('0.0.0.0', PORT)
    # Enable address reuse to prevent address-already-in-use errors on restart
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(server_address, AnalyserHTTPRequestHandler)
    
    # Try to resolve LAN IP for printout
    try:
        hostname = socket.gethostname()
        local_ip = socket.gethostbyname(hostname)
    except Exception:
        local_ip = '0.0.0.0'
        
    print(f"Starting server on http://localhost:{PORT}")
    if local_ip != '127.0.0.1' and local_ip != '0.0.0.0':
        print(f"LAN address: http://{local_ip}:{PORT}")
        
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server.")
        httpd.server_close()
