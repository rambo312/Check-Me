# CheckMe — Data Breach & Security Scanner

A free, privacy-first cybersecurity web tool that lets you check whether your **email**, **password**, or **files** have been exposed in known data breaches — all with no account or login required.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Project Structure](#project-structure)
- [How to Run](#how-to-run)
- [How Each Checker Works](#how-each-checker-works)
  - [Email Checker](#1-email-checker)
  - [Password Checker](#2-password-checker)
  - [File Scanner](#3-file-scanner)
- [APIs Used](#apis-used)
- [Privacy & Security](#privacy--security)
- [Known Limitations](#known-limitations)

---

## Overview

CheckMe is a two-page static website backed by a lightweight Node.js proxy server. The intro page (`intro.html`) presents the tool and links to the main scanner (`index.html`), which has three tabs for the different security checks.

The design follows a dark, terminal-inspired aesthetic (HackTheBox style) with a green-on-dark color scheme.

---

## Features

| Feature | Free | API Key Required |
|---|---|---|
| Email breach lookup | ✅ | ❌ |
| Password breach check (k-anonymity) | ✅ | ❌ |
| File virus scan (70+ AV engines) | ✅ | ✅ Free key from virustotal.com |

---

## Project Structure

```
FULL/
├── intro.html        # Landing / intro page
├── index.html        # Main scanner (Email, Password, File tabs)
├── style.css         # All styles for index.html
├── app.js            # All client-side logic (3 checkers)
├── server.js         # Node.js proxy server (required for File Scanner)
├── package.json      # Node dependencies
└── node_modules/     # Installed packages
```

### File Roles

| File | Purpose |
|---|---|
| `intro.html` | Self-contained landing page with inline CSS and no JS dependencies |
| `index.html` | Scanner UI — three tab panels (Email, Password, File) |
| `style.css` | HTB-inspired dark theme; variables, tabs, panels, results, loader |
| `app.js` | `checkEmail()`, `checkPassword()`, `checkFile()` + helpers |
| `server.js` | Express proxy: serves static files, forwards file uploads to VirusTotal, and proxies analysis result fetches to avoid browser CORS restrictions |

---

## How to Run

### Prerequisites

- [Node.js](https://nodejs.org) v16 or later

### Steps

```powershell
# 1. Navigate to the project folder
cd "C:\Users\alilo\OneDrive\Desktop\FULL"

# 2. Install dependencies (only needed once)
npm install

# 3. Start the proxy server
node server.js
```

The server starts at **http://localhost:3000**.

Open your browser and go to:

```
http://localhost:3000/intro.html
```

> **Note:** The Email and Password checkers work without the server (they call external APIs directly from the browser). The **File Scanner requires the server** to be running because direct browser requests to VirusTotal are blocked by CORS.

---

## How Each Checker Works

### 1. Email Checker

**File:** `app.js` → `checkEmail()`  
**API:** `https://api.xposedornot.com/v1/check-email/{email}`  
**Cost:** Free, no API key needed

#### Flow

```
User enters email
      │
      ▼
GET api.xposedornot.com/v1/check-email/{email}
      │
      ├── Response: { "Error": "Not found" }
      │         └──▶  ✅ Show "All clear"
      │
      └── Response: { "breaches": [["Site1", "Site2", ...]] }
                └──▶  🚨 Show "Breach detected" + list of sites
```

#### Important API behavior

The XposedOrNot API **always returns HTTP 200**, even for clean emails. The result is determined by parsing the JSON body:

| JSON body | Meaning |
|---|---|
| `{ "Error": "Not found", "email": null }` | Email is clean — not in any breach |
| `{ "breaches": [["Adobe","LinkedIn",...]], "status": "success" }` | Email was found in breaches |

The breach site names are stored in `data.breaches[0]` (an array of strings).

---

### 2. Password Checker

**File:** `app.js` → `checkPassword()`  
**API:** `https://api.pwnedpasswords.com/range/{prefix}`  
**Cost:** Free, no API key needed

#### k-Anonymity — How your password stays private

Your actual password is **never sent** anywhere. Instead:

```
1. SHA-1 hash the password entirely in the browser
   e.g. "password123"  →  "CBFDAC6008F9CAB4083784CBD1874F76618D2A97"

2. Send only the first 5 characters (the "prefix") to the API
   →  GET api.pwnedpasswords.com/range/CBFDA

3. The API returns ~800 matching hash suffixes with counts
   e.g. "C6008F9CAB4083784CBD1874F76618D2A97:9659952"

4. Locally compare the remaining hash ("suffix") against the list
   →  If a match is found: password is leaked + how many times
   →  If no match:         password is safe
```

The server never sees the full hash. The API only sees the first 5 hex characters — not enough to identify any password.

---

### 3. File Scanner

**File:** `app.js` → `checkFile()`  
**Proxy routes:** `POST /scan`, `GET /analysis/:id` in `server.js`  
**API:** [VirusTotal v3](https://www.virustotal.com/gui/home/upload)  
**Cost:** Free tier — requires a free API key from virustotal.com

#### Flow

```
User selects file + enters API key
      │
      ▼
POST http://localhost:3000/scan
  (server forwards to virustotal.com/api/v3/files)
      │
      ▼
Receive analysis ID
      │
      ▼
Wait 15 seconds for scan to complete
      │
      ▼
GET http://localhost:3000/analysis/{id}
  (server forwards to virustotal.com/api/v3/analyses/{id})
      │
      ▼
Parse stats.malicious + stats.suspicious + stats.harmless
      │
      ├── malicious = 0 AND suspicious = 0  →  ✅ File is clean
      └── malicious > 0 OR  suspicious > 0  →  🚨 Threats found
```

#### Why the proxy server is required

Browsers block direct requests to `virustotal.com` from web pages due to **CORS** (Cross-Origin Resource Sharing) policy. The local Node.js server acts as a middleman: the browser talks to `localhost:3000`, which then talks to VirusTotal and relays the response back.

#### File size limit

The free VirusTotal API accepts files up to **32 MB**. Larger files are rejected before upload with an error message.

---

## APIs Used

| API | Endpoint | Auth | Docs |
|---|---|---|---|
| XposedOrNot | `api.xposedornot.com/v1/check-email/` | None | [xposedornot.com](https://xposedornot.com) |
| Have I Been Pwned (Passwords) | `api.pwnedpasswords.com/range/` | None | [haveibeenpwned.com/API/v3](https://haveibeenpwned.com/API/v3) |
| VirusTotal v3 | `virustotal.com/api/v3/files` | Free API key | [developers.virustotal.com](https://developers.virustotal.com) |

---

## Privacy & Security

| What | How it's handled |
|---|---|
| **Email address** | Sent to XposedOrNot's server over HTTPS. XposedOrNot's privacy policy applies. |
| **Password** | Never leaves your browser. Only the first 5 characters of the SHA-1 hash are sent. |
| **File** | Uploaded to VirusTotal via your own API key. VirusTotal may store and share uploaded files for research. Do **not** upload confidential documents. |
| **No data stored locally** | The app stores nothing — no cookies, no localStorage, no tracking. |

---

## Known Limitations

- **Email results depend on XposedOrNot's database.** Not all breaches are indexed. A "safe" result does not guarantee the email has never been leaked.
- **VirusTotal free tier** is rate-limited to **4 requests per minute**. Scanning multiple files quickly may return a `429 Too Many Requests` error.
- **File scan wait time** is fixed at 15 seconds. Large or complex files may still be queued on VirusTotal's side, in which case stats may show zeros — try scanning again after a minute.
- **The proxy server must be running** for the File Scanner to work. Email and Password checkers work without it when served from `localhost`.
- **Opening HTML files directly** (via `file://` in the browser) may cause CORS errors for the email check on some browsers. Always use `http://localhost:3000`.
