// ShellDeck Offline Command Decoder & Safety Auditor (Linux Bash + PowerShell)
(() => {
  'use strict';

  const KNOWN_COMMANDS = {
    // Linux
    sudo: { shell: 'linux', desc: 'Execute the following command with elevated root (administrator) privileges.' },
    rm: { shell: 'linux', desc: 'Remove (delete) files or directories permanently (no Recycle Bin).' },
    find: { shell: 'linux', desc: 'Recursively search directory trees for files matching criteria (name, size, age).' },
    grep: { shell: 'linux', desc: 'Search plain-text data or files for lines matching a pattern or regex.' },
    tar: { shell: 'linux', desc: 'Create, inspect, or extract tape archive (.tar / .tar.gz) bundles.' },
    chmod: { shell: 'linux', desc: 'Change file or directory access permissions (read/write/execute).' },
    chown: { shell: 'linux', desc: 'Change file or directory user and group ownership.' },
    curl: { shell: 'linux', desc: 'Transfer data to or from a URL (HTTP, HTTPS, FTP, APIs).' },
    wget: { shell: 'linux', desc: 'Non-interactive network file downloader.' },
    ssh: { shell: 'linux', desc: 'Open encrypted remote shell or port-forwarding tunnel over SSH.' },
    scp: { shell: 'linux', desc: 'Securely copy files between local and remote hosts over SSH.' },
    rsync: { shell: 'linux', desc: 'Fast incremental file and directory synchronization tool.' },
    systemctl: { shell: 'linux', desc: 'Control and inspect systemd services, daemons, and boot targets.' },
    journalctl: { shell: 'linux', desc: 'Query and inspect systemd structured system and service logs.' },
    ss: { shell: 'linux', desc: 'Socket statistics utility (modern replacement for netstat).' },
    fuser: { shell: 'linux', desc: 'Identify or kill processes currently using a file, folder, or TCP/UDP port.' },
    ps: { shell: 'linux', desc: 'Report a snapshot of currently running processes.' },
    kill: { shell: 'linux', desc: 'Send a termination or control signal to a process by PID.' },
    pkill: { shell: 'linux', desc: 'Signal or terminate processes matched by name or command line.' },
    df: { shell: 'linux', desc: 'Report mounted filesystem disk space usage.' },
    du: { shell: 'linux', desc: 'Estimate file and directory disk space usage.' },
    tail: { shell: 'linux', desc: 'Output the last part of files (or follow live log updates).' },
    head: { shell: 'linux', desc: 'Output the first N lines of a file or stream.' },
    sed: { shell: 'linux', desc: 'Stream editor for filtering and transforming text (search/replace).' },
    awk: { shell: 'linux', desc: 'Pattern-scanning and column-processing text language.' },
    xargs: { shell: 'linux', desc: 'Build and execute command lines from standard input.' },
    docker: { shell: 'linux', desc: 'Manage Docker containers, images, volumes, and networks.' },
    git: { shell: 'linux', desc: 'Distributed version control operations on a Git repository.' },
    'firewall-cmd': { shell: 'linux', desc: 'Configure RHEL/Fedora firewalld zones, ports, and rich rules.' },
    restorecon: { shell: 'linux', desc: 'Restore default SELinux security contexts on files/directories.' },
    openssl: { shell: 'linux', desc: 'Cryptography toolkit for TLS inspection, certs, and random keys.' },
    jq: { shell: 'linux', desc: 'Command-line JSON processor, formatter, and query engine.' },
    dnf: { shell: 'linux', desc: 'RHEL/Fedora package manager for installing and updating RPM packages.' },
    apt: { shell: 'linux', desc: 'Debian/Ubuntu package manager for installing and updating packages.' },
    bash: { shell: 'linux', desc: 'Execute commands or a script using the GNU Bourne-Again Shell.' },
    sh: { shell: 'linux', desc: 'Execute commands or a script using the POSIX shell.' },

    // PowerShell
    'get-childitem': { shell: 'ps', desc: 'List files, folders, registry keys, or environment items.' },
    'select-string': { shell: 'ps', desc: 'Search text patterns inside files or pipeline strings (PowerShell grep).' },
    'where-object': { shell: 'ps', desc: 'Filter objects in the pipeline using a condition scriptblock.' },
    'select-object': { shell: 'ps', desc: 'Pick specific properties or first/last N objects from pipeline output.' },
    'sort-object': { shell: 'ps', desc: 'Sort pipeline objects by one or more properties.' },
    'foreach-object': { shell: 'ps', desc: 'Run a scriptblock operation against each item in the pipeline.' },
    'remove-item': { shell: 'ps', desc: 'Delete files, folders, or registry keys permanently.' },
    'copy-item': { shell: 'ps', desc: 'Copy files or folders from one location to another.' },
    'get-process': { shell: 'ps', desc: 'Retrieve running Windows processes with CPU/RAM metrics.' },
    'stop-process': { shell: 'ps', desc: 'Terminate one or more running processes by ID or name.' },
    'get-service': { shell: 'ps', desc: 'Query Windows services and their current running status.' },
    'restart-service': { shell: 'ps', desc: 'Stop and restart a Windows service.' },
    'get-nettcpconnection': { shell: 'ps', desc: 'Inspect active and listening TCP network sockets and owning PIDs.' },
    'test-netconnection': { shell: 'ps', desc: 'Diagnose network reachability, DNS, route, and TCP port connectivity.' },
    'invoke-webrequest': { shell: 'ps', desc: 'Send HTTP/HTTPS requests and return full status, headers, and body.' },
    'invoke-restmethod': { shell: 'ps', desc: 'Call REST APIs and auto-parse JSON/XML responses into objects.' },
    'invoke-expression': { shell: 'ps', desc: 'Evaluate and run an arbitrary string as PowerShell code (high risk if untrusted).' },
    'get-content': { shell: 'ps', desc: 'Read text lines or raw content from a file (supports -Tail and -Wait).' },
    'set-content': { shell: 'ps', desc: 'Write or overwrite text content into a file.' },
    'get-winevent': { shell: 'ps', desc: 'Query Windows Event Logs (System, Application, Security).' },
    'set-executionpolicy': { shell: 'ps', desc: 'Change PowerShell script execution trust policy.' },
    'unblock-file': { shell: 'ps', desc: 'Remove downloaded Zone.Identifier block so local scripts can run.' },
    'winget': { shell: 'ps', desc: 'Windows Package Manager CLI for searching, installing, and upgrading apps.' }
  };

  const FLAG_DICT = {
    '-r': 'Recursive (traverse subdirectories)',
    '-R': 'Recursive (traverse subdirectories)',
    '-f': 'Force action / suppress prompts (or archive filename in tar)',
    '-i': 'Interactive prompt, case-insensitive, or include headers (context-dependent)',
    '-v': 'Verbose output',
    '-n': 'Line numbers, numeric output, or count',
    '-l': 'Long format or listening sockets',
    '-a': 'All items (including hidden dotfiles) or archive mode',
    '-h': 'Human-readable sizes (KB/MB/GB)',
    '-p': 'Preserve attributes, show PID/process, or create parent directories',
    '-z': 'Gzip compression (tar) or zero-I/O scan (nc)',
    '-x': 'Extract archive (tar)',
    '-c': 'Create archive (tar)',
    '-t': 'TCP sockets (ss), timestamps (docker), or test/list',
    '-u': 'UDP sockets (ss), systemd unit (journalctl), or unified diff',
    '-k': 'Kill processes using resource (fuser) or insecure TLS (curl)',
    '-s': 'Silent mode (curl) or symbolic link (ln)',
    '-S': 'Show errors even in silent mode (curl)',
    '-L': 'Follow HTTP redirects (curl) or local SSH port forward',
    '-N': 'No remote shell command (SSH tunnel only)',
    '-d': 'Delete / data payload / highlight differences',
    '-F': 'Follow file by name across log rotation (tail)',
    '--hard': 'Discard all uncommitted working tree and index edits',
    '--soft': 'Move HEAD pointer while keeping changes staged',
    '--force': 'Force operation without safety checks',
    '--delete': 'Delete matching entries (destructive)',
    '--permanent': 'Persist firewall rule across reboots',
    '--reload': 'Reload active firewall rules',
    '--no-pager': 'Print output directly without opening less/more',
    '-recurse': 'Traverse all nested subdirectories',
    '-force': 'Override read-only/hidden checks and skip confirmation',
    '-whatif': 'Dry-run preview: shows what would happen without making changes',
    '-erroraction': 'Control error handling (e.g. SilentlyContinue, Stop)',
    '-descending': 'Sort from highest to lowest',
    '-passthru': 'Return the modified object to the pipeline',
    '-tail': 'Read only the last N lines of a file',
    '-wait': 'Keep watching file for newly appended lines'
  };

  const OPERATORS = {
    '|': 'Pipe: sends stdout/objects of the left command directly into the right command.',
    '&&': 'AND chain: runs the right command ONLY if the left command succeeds (exit code 0).',
    '||': 'OR fallback: runs the right command ONLY if the left command fails.',
    ';': 'Sequential separator: runs the next command regardless of previous exit code.',
    '>': 'Redirect stdout to a file (OVERWRITES existing file contents).',
    '>>': 'Redirect stdout to a file (APPENDS to the end of the file).',
    '2>/dev/null': 'Discard stderr (error messages) silently.'
  };

  const DANGER_RULES = [
    {
      pattern: /\brm\s+[^\n]*-[a-zA-Z]*r[a-zA-Z]*f|\brm\s+[^\n]*-[a-zA-Z]*f[a-zA-Z]*r/i,
      level: 'destructive',
      msg: 'Recursive forced deletion (rm -rf): permanently erases files and folders with no undo.'
    },
    {
      pattern: /\b(curl|wget)\b[^\n]*\|\s*(sudo\s+)?(ba)?sh\b/i,
      level: 'destructive',
      msg: 'Remote pipe-to-shell (curl/wget | bash): executes unreviewed remote code directly.'
    },
    {
      pattern: /\b(invoke-expression|iex)\b/i,
      level: 'destructive',
      msg: 'Invoke-Expression (iex): executes arbitrary string code — never run against untrusted URLs.'
    },
    {
      pattern: /\bchmod\s+(-R\s+)?777\b/i,
      level: 'destructive',
      msg: 'World-writable permissions (chmod 777): grants read/write/execute to every user on the system. Prefer 750 or 640.'
    },
    {
      pattern: /\bgit\s+reset\s+--hard\b|\bgit\s+clean\s+-[a-zA-Z]*f/i,
      level: 'destructive',
      msg: 'Irreversible Git discard: permanently wipes uncommitted edits or untracked files.'
    },
    {
      pattern: /\bremove-item\b[^\n]*-recurse[^\n]*-force|\bremove-item\b[^\n]*-force[^\n]*-recurse/i,
      level: 'destructive',
      msg: 'PowerShell recursive forced delete (Remove-Item -Recurse -Force): permanently deletes folder trees. Test with -WhatIf first.'
    },
    {
      pattern: /\b(fuser\s+-k|pkill\s+-9|kill\s+-9|stop-process[^\n]*-force)\b/i,
      level: 'destructive',
      msg: 'Force process termination: immediately kills matching processes without graceful shutdown.'
    },
    {
      pattern: /\bdocker\s+system\s+prune\b|\bfind\b[^\n]*-delete\b/i,
      level: 'destructive',
      msg: 'Bulk automated deletion: removes matching files or Docker assets permanently.'
    },
    {
      pattern: /\bsudo\b|\bset-executionpolicy\b|\bfirewall-cmd\b|\bnew-netfirewallrule\b/i,
      level: 'caution',
      msg: 'Elevated / system-state modification: changes privileges, firewall rules, or host configuration.'
    }
  ];

  // Tokenize a command preserving quoted strings and operators
  function tokenize(input) {
    const tokens = [];
    const regex = /(2>\/dev\/null|&&|\|\||>>|[|;>]|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|\S+)/g;
    let m;
    while ((m = regex.exec(input)) !== null) {
      tokens.push(m[1]);
    }
    return tokens;
  }

  window.decodeCommand = function decodeCommand(rawInput) {
    const text = (rawInput || '').trim();
    if (!text) {
      return { risk: 'safe', warnings: [], segments: [] };
    }

    const warnings = [];
    let risk = 'safe';
    for (const rule of DANGER_RULES) {
      if (rule.pattern.test(text)) {
        warnings.push({ level: rule.level, msg: rule.msg });
        if (rule.level === 'destructive') risk = 'destructive';
        else if (rule.level === 'caution' && risk !== 'destructive') risk = 'caution';
      }
    }

    const tokens = tokenize(text);
    const segments = [];
    let current = [];

    for (const tok of tokens) {
      if (OPERATORS[tok] && tok !== '2>/dev/null' && tok !== '>' && tok !== '>>') {
        if (current.length) segments.push({ type: 'cmd', tokens: current });
        segments.push({ type: 'op', token: tok, desc: OPERATORS[tok] });
        current = [];
      } else {
        current.push(tok);
      }
    }
    if (current.length) segments.push({ type: 'cmd', tokens: current });

    const analyzed = segments.map(seg => {
      if (seg.type === 'op') return seg;

      const items = [];
      let expectingCmd = true;
      for (const tok of seg.tokens) {
        const lower = tok.toLowerCase();

        if (OPERATORS[tok]) {
          items.push({ token: tok, kind: 'op', desc: OPERATORS[tok] });
          continue;
        }

        if (expectingCmd) {
          const info = KNOWN_COMMANDS[lower];
          if (info) {
            items.push({
              token: tok,
              kind: info.shell === 'ps' ? 'ps' : 'cmd',
              desc: info.desc
            });
            if (lower !== 'sudo') expectingCmd = false;
            continue;
          }
          expectingCmd = false;
          items.push({ token: tok, kind: 'cmd', desc: 'Executable, script, or subcommand.' });
          continue;
        }

        // Exact flag match (Linux long flag or PowerShell parameter)
        if (FLAG_DICT[tok] || FLAG_DICT[lower]) {
          const isDanger = ['-force', '--force', '--hard', '--delete', '-9'].includes(lower);
          items.push({
            token: tok,
            kind: isDanger ? 'danger' : 'flag',
            desc: FLAG_DICT[tok] || FLAG_DICT[lower]
          });
          continue;
        }

        // Bundled POSIX short flags like -rf, -xzvf, -tulpn
        if (/^-[a-zA-Z]{2,6}$/.test(tok)) {
          const parts = tok.slice(1).split('').map(ch => {
            const d = FLAG_DICT[`-${ch}`];
            return d ? `-${ch}: ${d}` : `-${ch}`;
          });
          const isDanger = tok.includes('r') && tok.includes('f');
          items.push({
            token: tok,
            kind: isDanger ? 'danger' : 'flag',
            desc: `Combined flags -> ${parts.join(' | ')}`
          });
          continue;
        }

        if (tok.startsWith('-')) {
          items.push({ token: tok, kind: 'flag', desc: 'Command option / parameter flag.' });
          continue;
        }

        if (/^["'].*["']$/.test(tok)) {
          items.push({ token: tok, kind: 'arg', desc: 'Quoted string argument / pattern / path.' });
          continue;
        }

        items.push({ token: tok, kind: 'arg', desc: 'Positional argument, path, host, or value.' });
      }
      return { type: 'cmd', items };
    });

    return { risk, warnings, segments: analyzed };
  };
})();
