function switchTab(panelId, clickedTab) {

document.querySelectorAll('.panel').forEach(function(panel) {
        panel.classList.remove('active');
    });

document.querySelectorAll('.tab').forEach(function(tab) {
        tab.classList.remove('active');
    });

document.getElementById(panelId).classList.add('active');

clickedTab.classList.add('active');
}

function showLoader(loaderId) {
    document.getElementById(loaderId).classList.add('show');
}

function hideLoader(loaderId) {
    document.getElementById(loaderId).classList.remove('show');
}

function showResult(resultId, type, titleText, bodyHTML) {

    var box = document.getElementById(resultId);

box.className = 'result ' + type + ' show';

box.innerHTML =
        '<div class="result-title">' + titleText + '</div>' +
        '<div class="result-body">'  + bodyHTML  + '</div>';
}

function hideResult(resultId) {
    document.getElementById(resultId).classList.remove('show');
}

async function checkEmail() {

var email = document.getElementById('emailInput').value.trim();

    if (!email) {
        alert('Please enter an email address.');
        return;
    }

showLoader('emailLoader');
    hideResult('emailResult');

    try {
        
        var response = await fetch(
            'https://api.xposedornot.com/v1/check-email/' + encodeURIComponent(email)
        );

hideLoader('emailLoader');

        var data = await response.json();

if (data.Error === 'Not found' || !data.breaches) {

showResult(
                'emailResult',
                'safe',
                '✅ All clear!',
                '<strong>' + email + '</strong> was not found in any known data breach.'
            );

        } else {

var names = (Array.isArray(data.breaches) && Array.isArray(data.breaches[0]))
                        ? data.breaches[0]
                        : [];
            var count = names.length;

            if (count === 0) {
                
                showResult(
                    'emailResult',
                    'safe',
                    '✅ All clear!',
                    '<strong>' + email + '</strong> was not found in any known data breach.'
                );
            } else {
                
                var listHTML = '<div class="breach-list">';
                names.forEach(function(name) {
                    listHTML += '<div class="breach-item">⚠ ' + name + '</div>';
                });
                listHTML += '</div>';

                showResult(
                    'emailResult',
                    'danger',
                    '🚨 Breach detected!',
                    '<strong>' + email + '</strong> appeared in <strong>' + count + ' breach(es)</strong>. Change your passwords on those services immediately.' + listHTML
                );
            }
        }

    } catch (err) {
        hideLoader('emailLoader');
        showResult('emailResult', 'error', '⚠ Connection error', 'Could not reach the server. Check your internet connection and try again.');
    }
}

async function checkPassword() {

var password = document.getElementById('passInput').value;

    if (!password) {
        alert('Please enter a password.');
        return;
    }

    showLoader('passLoader');
    hideResult('passResult');

    try {
        
        var encoded    = new TextEncoder().encode(password);
        var hashBuffer = await crypto.subtle.digest('SHA-1', encoded);
        var hashArray  = Array.from(new Uint8Array(hashBuffer));

var hashHex = hashArray
            .map(function(b) { return b.toString(16).padStart(2, '0'); })
            .join('')
            .toUpperCase();

var prefix = hashHex.slice(0, 5);
        var suffix = hashHex.slice(5);

var response = await fetch(
            'https://api.pwnedpasswords.com/range/' + prefix
        );

var text = await response.text();

        hideLoader('passLoader');

var found = false;
        var count = 0;

        text.split('\n').forEach(function(line) {
            var parts     = line.split(':');
            var lineSuffix = parts[0].trim();
            var lineCount  = parseInt(parts[1]);

            if (lineSuffix === suffix) {
                found = true;
                count = lineCount;
            }
        });

if (found) {

            var risk = 'Low';
            if (count > 100000) risk = 'Critical';
            else if (count > 10000) risk = 'High';
            else if (count > 1000)  risk = 'Medium';

            showResult(
                'passResult',
                'danger',
                '🚨 Password leaked!',
                'This password has been seen in data breaches <strong>' + count.toLocaleString() + ' times</strong>. Never use it anywhere.' +
                '<div class="stat-row"><span class="stat-label">Times seen</span><span class="stat-value">' + count.toLocaleString() + '</span></div>' +
                '<div class="stat-row"><span class="stat-label">Risk level</span><span class="stat-value">' + risk + '</span></div>'
            );

        } else {

            showResult(
                'passResult',
                'safe',
                '✅ Password is safe!',
                'This password was not found in any known breach database. Still, use a unique password for every website.'
            );
        }

    } catch (err) {
        hideLoader('passLoader');
        showResult('passResult', 'error', '⚠ Connection error', 'Could not reach the server. Check your internet connection and try again.');
    }
}

async function checkFile() {

var apiKey = document.getElementById('apiKey').value.trim();
    var file   = document.getElementById('fileInput').files[0];

    if (!apiKey) {
        alert('Please enter your VirusTotal API key.');
        return;
    }

    if (!file) {
        alert('Please select a file to scan.');
        return;
    }

var maxBytes = 32 * 1024 * 1024;
    if (file.size > maxBytes) {
        showResult('fileResult', 'error', '⚠ File too large', 'The free API accepts files up to 32 MB. Your file is ' + (file.size / 1024 / 1024).toFixed(1) + ' MB.');
        return;
    }

    showLoader('fileLoader');
    hideResult('fileResult');

    try {
        
        var formData = new FormData();
        formData.append('file', file);

        var uploadResponse = await fetch('http://localhost:3000/scan', {
            method: 'POST',
            headers: {
                'x-apikey': apiKey
            },
            body: formData
        });

        if (!uploadResponse.ok) {
            var statusCode = uploadResponse.status;
            if (statusCode === 401) throw new Error('Invalid API key. Get a free key at virustotal.com');
            throw new Error('Upload failed (status ' + statusCode + ')');
        }

var uploadData  = await uploadResponse.json();
        var analysisId  = uploadData.data.id;

var resultData;
        var maxAttempts = 20; 
        var attempt = 0;
        var isCompleted = false;

        while (attempt < maxAttempts && !isCompleted) {
            
            await new Promise(function(resolve) { setTimeout(resolve, 3000); });
            attempt++;

            var resultResponse = await fetch(
                'http://localhost:3000/analysis/' + encodeURIComponent(analysisId),
                {
                    headers: { 'x-apikey': apiKey }
                }
            );

            resultData = await resultResponse.json();

if (resultData && resultData.data && resultData.data.attributes) {
                if (resultData.data.attributes.status === 'completed') {
                    isCompleted = true;
                }
            }
        }

        if (!isCompleted) {
             throw new Error("The scan is taking too long to complete. Please check the result manually on VirusTotal later.");
        }

        var stats      = resultData.data.attributes.stats;

        var malicious  = stats.malicious  || 0;
        var suspicious = stats.suspicious || 0;
        var harmless   = stats.harmless   || 0;

        hideLoader('fileLoader');

var isClean = malicious === 0 && suspicious === 0;

        showResult(
            'fileResult',
            isClean ? 'safe' : 'danger',
            isClean ? '✅ File is clean!' : '🚨 Threats found!',
            '<strong>' + file.name + '</strong>' +
            '<div class="stat-row"><span class="stat-label">Malicious engines</span><span class="stat-value">' + malicious  + '</span></div>' +
            '<div class="stat-row"><span class="stat-label">Suspicious engines</span><span class="stat-value">' + suspicious + '</span></div>' +
            '<div class="stat-row"><span class="stat-label">Clean engines</span><span class="stat-value">'     + harmless   + '</span></div>'
        );

    } catch (err) {
        hideLoader('fileLoader');
        showResult('fileResult', 'error', '⚠ Error', err.message || 'Something went wrong. Try again.');
    }
}