// ShellDeck — Curated Linux (Bash / RHEL & Debian) + PowerShell (5.1 & 7+) Command Dataset
// 60+ paired commands across 11 categories + 5 multi-step playbooks.

window.CMD_CATEGORIES = [
  { id: 'files', label: 'Files & Search' },
  { id: 'processes', label: 'Processes & Ports' },
  { id: 'services', label: 'System & Services' },
  { id: 'network', label: 'Networking & SSH' },
  { id: 'disk', label: 'Disk & Archives' },
  { id: 'text', label: 'Text, Logs & JSON' },
  { id: 'permissions', label: 'Users & Permissions' },
  { id: 'git', label: 'Git & Workflows' },
  { id: 'docker', label: 'Docker & Containers' },
  { id: 'packages', label: 'Packages & Updates' },
  { id: 'automation', label: 'Automation & One-Liners' }
];

window.DEFAULT_COMMANDS = [
  // ================= FILES & SEARCH =================
  {
    id: 'find-files-name',
    title: 'Find files by name (recursive)',
    category: 'files',
    risk: 'safe',
    description: 'Search a directory tree recursively for files matching a wildcard pattern (case-insensitive).',
    keywords: ['search', 'locate', 'filename', 'wildcard', 'recursive', 'where is file'],
    params: [
      { key: 'path', label: 'Directory', defaultValue: '.', placeholder: '/var/log or C:\\Projects' },
      { key: 'pattern', label: 'Pattern', defaultValue: '*.log', placeholder: '*.conf' }
    ],
    linux: {
      cmd: 'find "{{path}}" -type f -iname "{{pattern}}" 2>/dev/null',
      flags: [
        { flag: '-type f', desc: 'Match regular files only (skip directories)' },
        { flag: '-iname', desc: 'Case-insensitive filename match' },
        { flag: '2>/dev/null', desc: 'Suppress permission denied stderr noise' }
      ]
    },
    powershell: {
      cmd: 'Get-ChildItem -Path "{{path}}" -Filter "{{pattern}}" -File -Recurse -ErrorAction SilentlyContinue',
      flags: [
        { flag: '-Filter', desc: 'Provider-level wildcard filter (faster than -Include)' },
        { flag: '-File', desc: 'Return files only, excluding directories' },
        { flag: '-Recurse', desc: 'Traverse all subdirectories' },
        { flag: '-ErrorAction SilentlyContinue', desc: 'Skip inaccessible folders cleanly' }
      ]
    }
  },
  {
    id: 'search-text-files',
    title: 'Search text inside files (recursive)',
    category: 'files',
    risk: 'safe',
    description: 'Find all occurrences of a string or pattern inside files under a directory with line numbers.',
    keywords: ['grep', 'findstr', 'search content', 'text in files', 'string search', 'code search'],
    params: [
      { key: 'query', label: 'Search text', defaultValue: 'ERROR', placeholder: 'connection refused' },
      { key: 'path', label: 'Directory', defaultValue: '.', placeholder: './src' }
    ],
    linux: {
      cmd: 'grep -rnI --color=auto "{{query}}" "{{path}}"',
      flags: [
        { flag: '-r', desc: 'Search directories recursively' },
        { flag: '-n', desc: 'Prefix each matching line with its line number' },
        { flag: '-I', desc: 'Ignore binary files automatically' }
      ]
    },
    powershell: {
      cmd: 'Get-ChildItem -Path "{{path}}" -File -Recurse -ErrorAction SilentlyContinue | Select-String -Pattern "{{query}}"',
      flags: [
        { flag: 'Get-ChildItem -File -Recurse', desc: 'Enumerate all files under target directory' },
        { flag: 'Select-String -Pattern', desc: 'Search file contents and output path, line number, and match' }
      ]
    }
  },
  {
    id: 'find-large-files',
    title: 'Find largest files in a directory',
    category: 'files',
    risk: 'safe',
    description: 'List the top largest files sorted by size descending to track down disk hogs.',
    keywords: ['big files', 'disk space', 'heavy files', 'largest', 'storage', 'du'],
    params: [
      { key: 'path', label: 'Directory', defaultValue: '.', placeholder: '/var or C:\\' },
      { key: 'count', label: 'Top N', defaultValue: '15', placeholder: '10' }
    ],
    linux: {
      cmd: 'find "{{path}}" -type f -printf "%s\\t%p\\n" 2>/dev/null | sort -rn | head -n {{count}} | numfmt --field=1 --to=iec',
      flags: [
        { flag: '-printf "%s\\t%p\\n"', desc: 'Print size in bytes and path separated by tab' },
        { flag: 'sort -rn', desc: 'Sort numerically in reverse (largest first)' },
        { flag: 'numfmt --to=iec', desc: 'Format byte counts into MiB/GiB' }
      ]
    },
    powershell: {
      cmd: 'Get-ChildItem -Path "{{path}}" -File -Recurse -ErrorAction SilentlyContinue | Sort-Object Length -Descending | Select-Object -First {{count}} FullName, @{Name="SizeMB";Expression={[math]::Round($_.Length/1MB,2)}}',
      flags: [
        { flag: 'Sort-Object Length -Descending', desc: 'Order files from largest to smallest' },
        { flag: 'Select-Object -First', desc: 'Limit output to top N results' },
        { flag: 'SizeMB calculated property', desc: 'Convert bytes to readable megabytes' }
      ]
    }
  },
  {
    id: 'find-recent-files',
    title: 'Find files modified in last N minutes',
    category: 'files',
    risk: 'safe',
    description: 'Locate files recently changed or written within a specific time window.',
    keywords: ['recently changed', 'modified', 'new files', 'latest', 'mtime', 'last hour'],
    params: [
      { key: 'path', label: 'Directory', defaultValue: '.', placeholder: '/etc' },
      { key: 'minutes', label: 'Minutes', defaultValue: '60', placeholder: '30' }
    ],
    linux: {
      cmd: 'find "{{path}}" -type f -mmin -{{minutes}} -ls 2>/dev/null',
      flags: [
        { flag: '-mmin -N', desc: 'Modified fewer than N minutes ago' },
        { flag: '-ls', desc: 'Display detailed metadata (size, timestamp, path)' }
      ]
    },
    powershell: {
      cmd: 'Get-ChildItem -Path "{{path}}" -File -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -gt (Get-Date).AddMinutes(-{{minutes}}) } | Select-Object LastWriteTime, FullName',
      flags: [
        { flag: 'LastWriteTime -gt', desc: 'Filter for timestamps newer than cutoff' },
        { flag: '(Get-Date).AddMinutes(-N)', desc: 'Compute rolling time window' }
      ]
    }
  },
  {
    id: 'copy-directory-recursive',
    title: 'Copy directory recursively (preserve metadata)',
    category: 'files',
    risk: 'caution',
    description: 'Clone an entire folder tree to a destination path while preserving structure.',
    keywords: ['cp', 'copy folder', 'duplicate', 'backup directory', 'mirror', 'rsync', 'robocopy'],
    params: [
      { key: 'src', label: 'Source', defaultValue: './source_dir', placeholder: '/opt/app' },
      { key: 'dest', label: 'Destination', defaultValue: './backup_dir', placeholder: '/opt/app_bak' }
    ],
    linux: {
      cmd: 'rsync -avh --progress "{{src}}/" "{{dest}}/"',
      flags: [
        { flag: '-a', desc: 'Archive mode: recursive + preserve symlinks, permissions, and timestamps' },
        { flag: '-v -h', desc: 'Verbose output with human-readable byte sizes' },
        { flag: '--progress', desc: 'Show live per-file transfer progress' }
      ]
    },
    powershell: {
      cmd: 'Copy-Item -Path "{{src}}" -Destination "{{dest}}" -Recurse -Force',
      flags: [
        { flag: '-Recurse', desc: 'Copy all nested files and subdirectories' },
        { flag: '-Force', desc: 'Overwrite existing read-only or hidden files' }
      ]
    }
  },
  {
    id: 'delete-directory-force',
    title: 'Delete directory and all contents',
    category: 'files',
    risk: 'destructive',
    description: 'Permanently remove a directory and everything inside it without confirmation prompts.',
    keywords: ['rm -rf', 'remove folder', 'delete dir', 'wipe', 'clean directory'],
    params: [
      { key: 'target', label: 'Target directory', defaultValue: './build_temp', placeholder: './dist' }
    ],
    linux: {
      cmd: 'rm -rf -- "{{target}}"',
      flags: [
        { flag: '-r', desc: 'Remove directories and their contents recursively' },
        { flag: '-f', desc: 'Force deletion without prompting or failing on missing files' },
        { flag: '--', desc: 'End of options marker (protects against names starting with -)' }
      ]
    },
    powershell: {
      cmd: 'Remove-Item -Path "{{target}}" -Recurse -Force',
      flags: [
        { flag: '-Recurse', desc: 'Delete all child items inside the folder' },
        { flag: '-Force', desc: 'Include hidden and read-only items without prompting' }
      ]
    }
  },
  {
    id: 'checksum-sha256',
    title: 'Verify file SHA-256 checksum',
    category: 'files',
    risk: 'safe',
    description: 'Calculate the cryptographic SHA-256 hash of a file to verify download integrity.',
    keywords: ['hash', 'sha256', 'integrity', 'verify download', 'checksum'],
    params: [
      { key: 'file', label: 'File path', defaultValue: './installer.zip', placeholder: 'archive.tar.gz' }
    ],
    linux: {
      cmd: 'sha256sum "{{file}}"',
      flags: [
        { flag: 'sha256sum', desc: 'Compute and print SHA-256 digest (use -c to verify against a checksum file)' }
      ]
    },
    powershell: {
      cmd: 'Get-FileHash -Path "{{file}}" -Algorithm SHA256 | Select-Object Algorithm, Hash, Path',
      flags: [
        { flag: '-Algorithm SHA256', desc: 'Specify SHA-256 hashing algorithm' }
      ]
    }
  },
  {
    id: 'create-symlink',
    title: 'Create a symbolic link',
    category: 'files',
    risk: 'caution',
    description: 'Point a link path to an existing target file or directory.',
    keywords: ['symlink', 'ln -s', 'shortcut', 'link', 'symbolic'],
    params: [
      { key: 'target', label: 'Real target', defaultValue: '/opt/app/current', placeholder: 'C:\\Tools\\app' },
      { key: 'link', label: 'Link path', defaultValue: '/usr/local/bin/app', placeholder: 'C:\\bin\\app' }
    ],
    linux: {
      cmd: 'ln -sfn "{{target}}" "{{link}}"',
      flags: [
        { flag: '-s', desc: 'Create a symbolic (soft) link instead of hard link' },
        { flag: '-f', desc: 'Replace existing destination link' },
        { flag: '-n', desc: 'Treat existing symlink to directory as normal file (prevents nesting)' }
      ]
    },
    powershell: {
      cmd: 'New-Item -ItemType SymbolicLink -Path "{{link}}" -Target "{{target}}" -Force',
      flags: [
        { flag: '-ItemType SymbolicLink', desc: 'Create NTFS symlink (requires Admin or Developer Mode)' },
        { flag: '-Target', desc: 'The real file or folder the symlink points to' }
      ]
    }
  },
  {
    id: 'delete-old-files',
    title: 'Delete files older than N days',
    category: 'files',
    risk: 'destructive',
    description: 'Purge stale log or temp files older than a retention threshold.',
    keywords: ['cleanup', 'purge', 'retention', 'old logs', 'mtime', 'prune files'],
    params: [
      { key: 'path', label: 'Directory', defaultValue: './logs', placeholder: '/var/log/app' },
      { key: 'days', label: 'Older than (days)', defaultValue: '14', placeholder: '30' }
    ],
    linux: {
      cmd: 'find "{{path}}" -type f -mtime +{{days}} -delete',
      flags: [
        { flag: '-mtime +N', desc: 'Modified strictly more than N days ago' },
        { flag: '-delete', desc: 'Remove matching files (test with -print first to dry-run)' }
      ]
    },
    powershell: {
      cmd: 'Get-ChildItem -Path "{{path}}" -File -Recurse | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-{{days}}) } | Remove-Item -Force',
      flags: [
        { flag: 'AddDays(-N)', desc: 'Cutoff timestamp N days in the past' },
        { flag: 'Remove-Item -Force', desc: 'Delete matched files (add -WhatIf to preview safely)' }
      ]
    }
  },

  // ================= PROCESSES & PORTS =================
  {
    id: 'find-process-on-port',
    title: 'Find which process is using a port',
    category: 'processes',
    risk: 'safe',
    description: 'Identify the PID and program name listening on a specific TCP/UDP port.',
    keywords: ['port in use', 'eaddrinuse', 'listening', 'what is using port', 'netstat', 'ss', 'lsof'],
    params: [
      { key: 'port', label: 'Port', defaultValue: '3000', placeholder: '8080' }
    ],
    linux: {
      cmd: 'sudo ss -tulpn | grep ":{{port}}\\b"',
      flags: [
        { flag: '-t -u', desc: 'Show TCP and UDP sockets' },
        { flag: '-l', desc: 'Show listening sockets only' },
        { flag: '-p', desc: 'Show owning process name and PID' },
        { flag: '-n', desc: 'Numeric port numbers (no DNS/service resolution)' }
      ]
    },
    powershell: {
      cmd: 'Get-NetTCPConnection -LocalPort {{port}} -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, State, OwningProcess, @{Name="ProcessName";Expression={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}}',
      flags: [
        { flag: '-LocalPort', desc: 'Filter TCP sockets bound to the target port' },
        { flag: 'OwningProcess', desc: 'Maps directly to the Windows PID' }
      ]
    }
  },
  {
    id: 'kill-process-by-port',
    title: 'Kill process occupying a port',
    category: 'processes',
    risk: 'destructive',
    description: 'Forcefully terminate whatever process is bound to the specified local TCP port.',
    keywords: ['free port', 'kill port', 'stop server', 'port busy', 'eaddrinuse'],
    params: [
      { key: 'port', label: 'Port', defaultValue: '3000', placeholder: '8080' }
    ],
    linux: {
      cmd: 'sudo fuser -k {{port}}/tcp',
      flags: [
        { flag: '-k', desc: 'Send SIGKILL to processes accessing the specified TCP socket' },
        { flag: '{{port}}/tcp', desc: 'Target TCP port namespace' }
      ]
    },
    powershell: {
      cmd: 'Get-NetTCPConnection -LocalPort {{port}} -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }',
      flags: [
        { flag: 'ForEach-Object', desc: 'Iterate over each matching socket PID' },
        { flag: 'Stop-Process -Force', desc: 'Terminate the process immediately' }
      ]
    }
  },
  {
    id: 'list-top-memory',
    title: 'Top processes by memory usage',
    category: 'processes',
    risk: 'safe',
    description: 'Display the highest RAM-consuming processes sorted descending.',
    keywords: ['ram', 'memory leak', 'high memory', 'top', 'ps', 'task manager'],
    params: [
      { key: 'count', label: 'Top N', defaultValue: '10', placeholder: '15' }
    ],
    linux: {
      cmd: 'ps aux --sort=-%mem | head -n $(( {{count}} + 1 ))',
      flags: [
        { flag: 'aux', desc: 'Show all users processes with user and memory columns' },
        { flag: '--sort=-%mem', desc: 'Sort descending by resident memory percentage' }
      ]
    },
    powershell: {
      cmd: 'Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First {{count}} Id, ProcessName, @{Name="RAM_MB";Expression={[math]::Round($_.WorkingSet64/1MB,1)}}',
      flags: [
        { flag: 'WorkingSet64', desc: 'Physical RAM currently allocated to the process in bytes' },
        { flag: 'Sort-Object -Descending', desc: 'Show heaviest consumers first' }
      ]
    }
  },
  {
    id: 'list-all-listening-ports',
    title: 'List all listening TCP/UDP ports',
    category: 'processes',
    risk: 'safe',
    description: 'Audit every open listening socket and owning process on the local machine.',
    keywords: ['open ports', 'sockets', 'netstat', 'ss', 'audit ports', 'listening'],
    params: [],
    linux: {
      cmd: 'sudo ss -tulpn',
      flags: [
        { flag: '-tulpn', desc: 'TCP (-t), UDP (-u), Listening (-l), Process (-p), Numeric (-n)' }
      ]
    },
    powershell: {
      cmd: 'Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess, @{Name="Process";Expression={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}} | Sort-Object LocalPort',
      flags: [
        { flag: '-State Listen', desc: 'Show only sockets actively accepting connections' },
        { flag: 'Sort-Object LocalPort', desc: 'Order ascending by port number' }
      ]
    }
  },
  {
    id: 'kill-process-name',
    title: 'Force-kill process by name',
    category: 'processes',
    risk: 'destructive',
    description: 'Terminate all running instances of a named process immediately.',
    keywords: ['pkill', 'killall', 'stop app', 'end task', 'terminate'],
    params: [
      { key: 'name', label: 'Process name', defaultValue: 'node', placeholder: 'python' }
    ],
    linux: {
      cmd: 'pkill -9 -f "{{name}}"',
      flags: [
        { flag: '-9', desc: 'Send SIGKILL (immediate, cannot be caught)' },
        { flag: '-f', desc: 'Match against full command line, not just short name' }
      ]
    },
    powershell: {
      cmd: 'Stop-Process -Name "{{name}}" -Force -ErrorAction SilentlyContinue',
      flags: [
        { flag: '-Name', desc: 'Process name without .exe extension' },
        { flag: '-Force', desc: 'Kill without confirmation prompt' }
      ]
    }
  },
  {
    id: 'env-variables',
    title: 'Search environment variables',
    category: 'processes',
    risk: 'safe',
    description: 'Filter current session environment variables by name.',
    keywords: ['env', 'path', 'environment', 'printenv', 'variables'],
    params: [
      { key: 'filter', label: 'Name filter', defaultValue: 'PATH', placeholder: 'JAVA' }
    ],
    linux: {
      cmd: 'printenv | grep -i "{{filter}}"',
      flags: [
        { flag: 'printenv', desc: 'Output all exported environment variables' },
        { flag: 'grep -i', desc: 'Case-insensitive filter' }
      ]
    },
    powershell: {
      cmd: 'Get-ChildItem Env: | Where-Object { $_.Name -like "*{{filter}}*" }',
      flags: [
        { flag: 'Env:', desc: 'PowerShell Environment drive provider' },
        { flag: '-like', desc: 'Case-insensitive wildcard match' }
      ]
    }
  },

  // ================= SYSTEM & SERVICES =================
  {
    id: 'service-status',
    title: 'Check service status',
    category: 'services',
    risk: 'safe',
    description: 'Inspect whether a background service/daemon is active, failed, or stopped.',
    keywords: ['systemd', 'systemctl', 'daemon', 'is running', 'windows service'],
    params: [
      { key: 'service', label: 'Service name', defaultValue: 'nginx', placeholder: 'sshd or Spooler' }
    ],
    linux: {
      cmd: 'systemctl status "{{service}}" --no-pager',
      flags: [
        { flag: 'status', desc: 'Show active state, PID, cgroup, and recent log lines' },
        { flag: '--no-pager', desc: 'Print directly to stdout without opening less' }
      ]
    },
    powershell: {
      cmd: 'Get-Service -Name "{{service}}" | Select-Object Name, Status, StartType, DisplayName',
      flags: [
        { flag: 'Get-Service', desc: 'Query Windows Service Control Manager' },
        { flag: 'StartType', desc: 'Shows Automatic, Manual, or Disabled boot behavior' }
      ]
    }
  },
  {
    id: 'service-restart',
    title: 'Restart a system service',
    category: 'services',
    risk: 'caution',
    description: 'Gracefully stop and start a service to apply configuration changes.',
    keywords: ['reload', 'restart daemon', 'bounce service', 'systemctl restart'],
    params: [
      { key: 'service', label: 'Service name', defaultValue: 'nginx', placeholder: 'docker or W3SVC' }
    ],
    linux: {
      cmd: 'sudo systemctl restart "{{service}}" && systemctl is-active --quiet "{{service}}" && echo "Active"',
      flags: [
        { flag: 'restart', desc: 'Stop then start the systemd unit' },
        { flag: 'is-active --quiet', desc: 'Exit 0 only if service came back up healthy' }
      ]
    },
    powershell: {
      cmd: 'Restart-Service -Name "{{service}}" -PassThru',
      flags: [
        { flag: '-PassThru', desc: 'Return the updated service object so you can verify Running state' }
      ]
    }
  },
  {
    id: 'service-enable-boot',
    title: 'Enable & start a service on boot',
    category: 'services',
    risk: 'caution',
    description: 'Configure a service to start automatically at system boot and start it now.',
    keywords: ['autostart', 'boot', 'enable service', 'automatic', 'systemctl enable'],
    params: [
      { key: 'service', label: 'Service name', defaultValue: 'docker', placeholder: 'sshd or Spooler' }
    ],
    linux: {
      cmd: 'sudo systemctl enable --now "{{service}}"',
      flags: [
        { flag: 'enable', desc: 'Create boot-time systemd symlinks' },
        { flag: '--now', desc: 'Start the unit immediately in the same command' }
      ]
    },
    powershell: {
      cmd: 'Set-Service -Name "{{service}}" -StartupType Automatic; Start-Service -Name "{{service}}"',
      flags: [
        { flag: '-StartupType Automatic', desc: 'Launch service automatically at Windows boot' },
        { flag: 'Start-Service', desc: 'Start the service immediately' }
      ]
    }
  },
  {
    id: 'service-logs',
    title: 'View recent service / system logs',
    category: 'services',
    risk: 'safe',
    description: 'Inspect the latest log entries for a specific service or application event source.',
    keywords: ['journalctl', 'event viewer', 'crash logs', 'troubleshoot', 'errors'],
    params: [
      { key: 'service', label: 'Service / Log', defaultValue: 'sshd', placeholder: 'nginx or System' },
      { key: 'lines', label: 'Entries', defaultValue: '50', placeholder: '100' }
    ],
    linux: {
      cmd: 'sudo journalctl -u "{{service}}" -n {{lines}} --no-pager',
      flags: [
        { flag: '-u', desc: 'Filter logs to a specific systemd unit' },
        { flag: '-n', desc: 'Show the last N journal entries' },
        { flag: '--no-pager', desc: 'Output directly without paging' }
      ]
    },
    powershell: {
      cmd: 'Get-WinEvent -LogName "{{service}}" -MaxEvents {{lines}} -ErrorAction SilentlyContinue | Select-Object TimeCreated, LevelDisplayName, Id, Message',
      flags: [
        { flag: 'Get-WinEvent', desc: 'Modern Windows Event Log cmdlet (System, Application, Security)' },
        { flag: '-MaxEvents', desc: 'Limit number of recent events returned' }
      ]
    }
  },
  {
    id: 'system-info',
    title: 'System uptime, OS & hardware summary',
    category: 'services',
    risk: 'safe',
    description: 'Quickly print OS version, kernel/build, uptime, and CPU/RAM specs.',
    keywords: ['uname', 'uptime', 'os version', 'specs', 'hostnamectl', 'computer info'],
    params: [],
    linux: {
      cmd: 'hostnamectl && uptime -p && free -h',
      flags: [
        { flag: 'hostnamectl', desc: 'Show OS distro, kernel version, and architecture' },
        { flag: 'uptime -p', desc: 'Pretty-print system uptime' },
        { flag: 'free -h', desc: 'Show RAM and swap usage in human-readable units' }
      ]
    },
    powershell: {
      cmd: 'Get-ComputerInfo | Select-Object CsName, WindowsProductName, WindowsVersion, OsUptime, CsNumberOfLogicalProcessors, @{Name="RAM_GB";Expression={[math]::Round($_.CsTotalPhysicalMemory/1GB,1)}}',
      flags: [
        { flag: 'Get-ComputerInfo', desc: 'Collect OS and hardware inventory in one object' },
        { flag: 'OsUptime', desc: 'Time elapsed since last boot' }
      ]
    }
  },
  {
    id: 'list-failed-services',
    title: 'List all failed or stopped auto-start services',
    category: 'services',
    risk: 'safe',
    description: 'Find services that are supposed to be running but have crashed or stopped.',
    keywords: ['broken service', 'failed units', 'health check', 'audit services'],
    params: [],
    linux: {
      cmd: 'systemctl --failed --no-pager',
      flags: [
        { flag: '--failed', desc: 'Show only systemd units currently in a failed state' }
      ]
    },
    powershell: {
      cmd: 'Get-CimInstance Win32_Service | Where-Object { $_.StartMode -eq "Auto" -and $_.State -ne "Running" } | Select-Object Name, DisplayName, State',
      flags: [
        { flag: 'Win32_Service', desc: 'Exposes StartMode and State via CIM' },
        { flag: 'StartMode -eq "Auto"', desc: 'Targets services configured to start automatically' }
      ]
    }
  },

  // ================= NETWORKING & SSH =================
  {
    id: 'test-port-reachability',
    title: 'Test TCP port connectivity to a host',
    category: 'network',
    risk: 'safe',
    description: 'Check if a remote server is reachable on a specific TCP port (firewall / network test).',
    keywords: ['telnet', 'nc', 'netcat', 'ping port', 'firewall test', 'tnc', 'connection'],
    params: [
      { key: 'host', label: 'Host / IP', defaultValue: '10.0.0.10', placeholder: 'api.example.com' },
      { key: 'port', label: 'Port', defaultValue: '443', placeholder: '5432' }
    ],
    linux: {
      cmd: 'nc -vz -w 3 "{{host}}" {{port}}',
      flags: [
        { flag: '-v', desc: 'Verbose connection status output' },
        { flag: '-z', desc: 'Zero-I/O mode (scan without sending data)' },
        { flag: '-w 3', desc: '3-second connection timeout' }
      ]
    },
    powershell: {
      cmd: 'Test-NetConnection -ComputerName "{{host}}" -Port {{port}} -InformationLevel Detailed',
      flags: [
        { flag: '-Port', desc: 'Perform TCP 3-way handshake test against target port' },
        { flag: '-InformationLevel Detailed', desc: 'Include resolved IP, source interface, and latency' }
      ]
    }
  },
  {
    id: 'http-request-curl',
    title: 'Send HTTP GET request & inspect headers',
    category: 'network',
    risk: 'safe',
    description: 'Fetch a URL and display HTTP status code, response headers, and latency.',
    keywords: ['curl', 'api test', 'http', 'rest', 'headers', 'status code', 'invoke-webrequest'],
    params: [
      { key: 'url', label: 'URL', defaultValue: 'https://httpbin.org/get', placeholder: 'http://localhost:8080/health' }
    ],
    linux: {
      cmd: 'curl -sS -i -w "\\nHTTP %{http_code} | Time: %{time_total}s\\n" "{{url}}"',
      flags: [
        { flag: '-sS', desc: 'Silent progress bar, but still show errors' },
        { flag: '-i', desc: 'Include HTTP response headers in output' },
        { flag: '-w', desc: 'Append formatted status code and total duration' }
      ]
    },
    powershell: {
      cmd: 'Invoke-WebRequest -Uri "{{url}}" -UseBasicParsing | Select-Object StatusCode, StatusDescription, Headers',
      flags: [
        { flag: '-UseBasicParsing', desc: 'Avoids IE DOM engine dependency in PowerShell 5.1' },
        { flag: 'StatusCode / Headers', desc: 'Inspect response metadata cleanly' }
      ]
    }
  },
  {
    id: 'http-post-json',
    title: 'Send HTTP POST with JSON body',
    category: 'network',
    risk: 'caution',
    description: 'Post a JSON payload to a REST API endpoint and print the response.',
    keywords: ['curl post', 'json api', 'webhook', 'invoke-restmethod', 'rest post'],
    params: [
      { key: 'url', label: 'Endpoint URL', defaultValue: 'https://httpbin.org/post', placeholder: 'http://localhost:3000/api/items' },
      { key: 'json', label: 'JSON Body', defaultValue: '{"status":"ok"}', placeholder: '{"name":"test"}' }
    ],
    linux: {
      cmd: "curl -sS -X POST -H 'Content-Type: application/json' -d '{{json}}' \"{{url}}\"",
      flags: [
        { flag: '-X POST', desc: 'HTTP POST method' },
        { flag: '-H', desc: 'Set Content-Type header to application/json' },
        { flag: '-d', desc: 'Request body payload' }
      ]
    },
    powershell: {
      cmd: "Invoke-RestMethod -Method Post -Uri \"{{url}}\" -ContentType 'application/json' -Body '{{json}}'",
      flags: [
        { flag: 'Invoke-RestMethod', desc: 'Automatically parses JSON response into PowerShell objects' },
        { flag: '-ContentType', desc: 'Sets application/json MIME header' }
      ]
    }
  },
  {
    id: 'dns-lookup',
    title: 'DNS lookup (A / CNAME / TXT records)',
    category: 'network',
    risk: 'safe',
    description: 'Query DNS records for a domain to verify resolution or propagation.',
    keywords: ['dig', 'nslookup', 'dns', 'domain', 'resolve', 'ip address'],
    params: [
      { key: 'domain', label: 'Domain', defaultValue: 'github.com', placeholder: 'example.com' },
      { key: 'type', label: 'Record type', defaultValue: 'A', placeholder: 'TXT, MX, CNAME' }
    ],
    linux: {
      cmd: 'dig +short "{{domain}}" {{type}}',
      flags: [
        { flag: '+short', desc: 'Return concise answer lines only' },
        { flag: '{{type}}', desc: 'Record type (A, AAAA, CNAME, MX, TXT)' }
      ]
    },
    powershell: {
      cmd: 'Resolve-DnsName -Name "{{domain}}" -Type {{type}}',
      flags: [
        { flag: '-Type', desc: 'DNS record type to query (A, AAAA, CNAME, MX, TXT)' }
      ]
    }
  },
  {
    id: 'show-ip-addresses',
    title: 'Show local IP addresses & interfaces',
    category: 'network',
    risk: 'safe',
    description: 'Display active IPv4 addresses assigned to local network adapters.',
    keywords: ['ifconfig', 'ipconfig', 'my ip', 'network adapter', 'nic', 'ipv4'],
    params: [],
    linux: {
      cmd: 'ip -4 -br addr show',
      flags: [
        { flag: '-4', desc: 'Show IPv4 addresses only' },
        { flag: '-br', desc: 'Brief tabular output (interface, state, CIDR)' }
      ]
    },
    powershell: {
      cmd: 'Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notlike "*Loopback*" } | Select-Object InterfaceAlias, IPAddress, PrefixLength',
      flags: [
        { flag: '-AddressFamily IPv4', desc: 'Filter to IPv4 bindings' },
        { flag: 'PrefixLength', desc: 'Subnet mask in CIDR notation (e.g. 24)' }
      ]
    }
  },
  {
    id: 'ssh-tunnel-local',
    title: 'SSH local port forwarding tunnel',
    category: 'network',
    risk: 'safe',
    description: 'Forward a local port securely through an SSH jump host to a remote internal service.',
    keywords: ['ssh tunnel', 'port forward', 'bastion', 'jump host', 'database tunnel'],
    params: [
      { key: 'localPort', label: 'Local port', defaultValue: '5432', placeholder: '8080' },
      { key: 'remoteHost', label: 'Target host', defaultValue: '127.0.0.1', placeholder: 'db.internal' },
      { key: 'remotePort', label: 'Target port', defaultValue: '5432', placeholder: '5432' },
      { key: 'sshHost', label: 'SSH server', defaultValue: 'user@10.0.0.5', placeholder: 'admin@bastion' }
    ],
    linux: {
      cmd: 'ssh -N -L {{localPort}}:{{remoteHost}}:{{remotePort}} "{{sshHost}}"',
      flags: [
        { flag: '-N', desc: 'Do not execute a remote shell command (tunnel only)' },
        { flag: '-L', desc: 'Bind local port and forward traffic to remoteHost:remotePort' }
      ]
    },
    powershell: {
      cmd: 'ssh -N -L {{localPort}}:{{remoteHost}}:{{remotePort}} "{{sshHost}}"',
      flags: [
        { flag: 'OpenSSH Client', desc: 'Built into Windows 10/11 PowerShell with identical syntax' },
        { flag: '-N -L', desc: 'Forward local port without opening an interactive shell' }
      ]
    }
  },
  {
    id: 'scp-copy-remote',
    title: 'Copy file to remote server over SSH (SCP)',
    category: 'network',
    risk: 'caution',
    description: 'Securely upload a local file to a remote Linux/Windows SSH host.',
    keywords: ['scp', 'upload', 'transfer file', 'ssh copy', 'send file'],
    params: [
      { key: 'localFile', label: 'Local file', defaultValue: './app.tar.gz', placeholder: './config.yaml' },
      { key: 'remoteDest', label: 'Remote dest', defaultValue: 'user@10.0.0.5:/tmp/', placeholder: 'admin@server:/opt/' }
    ],
    linux: {
      cmd: 'scp -p "{{localFile}}" "{{remoteDest}}"',
      flags: [
        { flag: '-p', desc: 'Preserve modification times and permissions (use -r for folders)' }
      ]
    },
    powershell: {
      cmd: 'scp -p "{{localFile}}" "{{remoteDest}}"',
      flags: [
        { flag: 'scp', desc: 'Uses native Windows OpenSSH client' },
        { flag: '-p', desc: 'Preserve timestamps and modes (add -r for directories)' }
      ]
    }
  },
  {
    id: 'firewall-open-port',
    title: 'Allow inbound TCP port in firewall',
    category: 'network',
    risk: 'caution',
    description: 'Create a persistent firewall rule allowing inbound traffic on a specific TCP port.',
    keywords: ['firewall', 'firewall-cmd', 'open port', 'inbound rule', 'ufw', 'netfirewall'],
    params: [
      { key: 'port', label: 'Port', defaultValue: '8080', placeholder: '443' },
      { key: 'name', label: 'Rule name', defaultValue: 'Allow-App-8080', placeholder: 'Allow-HTTPS' }
    ],
    linux: {
      cmd: 'sudo firewall-cmd --permanent --add-port={{port}}/tcp && sudo firewall-cmd --reload',
      flags: [
        { flag: '--permanent', desc: 'Persist rule across reboots (RHEL/Rocky/Fedora firewalld)' },
        { flag: '--reload', desc: 'Apply permanent rules to the active firewall immediately' }
      ]
    },
    powershell: {
      cmd: 'New-NetFirewallRule -DisplayName "{{name}}" -Direction Inbound -Protocol TCP -LocalPort {{port}} -Action Allow',
      flags: [
        { flag: '-Direction Inbound', desc: 'Apply rule to incoming connections' },
        { flag: '-Action Allow', desc: 'Permit matching traffic (requires elevated PowerShell)' }
      ]
    }
  },
  {
    id: 'check-tls-cert',
    title: 'Inspect remote SSL/TLS certificate expiration',
    category: 'network',
    risk: 'safe',
    description: 'Check issuer and expiration date of an HTTPS endpoint certificate.',
    keywords: ['ssl', 'tls', 'certificate', 'expiry', 'https', 'openssl'],
    params: [
      { key: 'host', label: 'Domain', defaultValue: 'github.com', placeholder: 'example.com' }
    ],
    linux: {
      cmd: 'echo | openssl s_client -servername "{{host}}" -connect "{{host}}:443" 2>/dev/null | openssl x509 -noout -dates -subject',
      flags: [
        { flag: '-servername', desc: 'Send SNI header for multi-tenant HTTPS servers' },
        { flag: 'x509 -dates', desc: 'Print NotBefore and NotAfter expiration dates' }
      ]
    },
    powershell: {
      cmd: '$req = [Net.HttpWebRequest]::Create("https://{{host}}"); try { $req.GetResponse().Dispose() } catch {}; [PSCustomObject]@{ Subject = $req.ServicePoint.Certificate.Subject; Expires = $req.ServicePoint.Certificate.GetExpirationDateString() }',
      flags: [
        { flag: 'ServicePoint.Certificate', desc: 'Extracts the X.509 certificate negotiated during TLS handshake' }
      ]
    }
  },

  // ================= DISK & ARCHIVES =================
  {
    id: 'disk-free-space',
    title: 'Check disk space usage on all drives',
    category: 'disk',
    risk: 'safe',
    description: 'View total, used, and available storage across mounted filesystems or drives.',
    keywords: ['df', 'storage', 'free space', 'hard drive', 'disk full', 'volume'],
    params: [],
    linux: {
      cmd: 'df -hT -x tmpfs -x devtmpfs',
      flags: [
        { flag: '-h', desc: 'Human-readable sizes (GiB/TiB)' },
        { flag: '-T', desc: 'Show filesystem type (xfs, ext4, etc.)' },
        { flag: '-x tmpfs', desc: 'Exclude virtual memory mounts for cleaner output' }
      ]
    },
    powershell: {
      cmd: 'Get-PSDrive -PSProvider FileSystem | Select-Object Name, @{Name="UsedGB";Expression={[math]::Round($_.Used/1GB,2)}}, @{Name="FreeGB";Expression={[math]::Round($_.Free/1GB,2)}}',
      flags: [
        { flag: '-PSProvider FileSystem', desc: 'Show only disk volumes (skip Registry/Env drives)' }
      ]
    }
  },
  {
    id: 'folder-size-summary',
    title: 'Calculate size of each subfolder',
    category: 'disk',
    risk: 'safe',
    description: 'Measure disk usage of immediate subdirectories to see which folder is growing.',
    keywords: ['du', 'folder size', 'directory size', 'what is taking space'],
    params: [
      { key: 'path', label: 'Directory', defaultValue: '.', placeholder: '/var or C:\\Users' }
    ],
    linux: {
      cmd: 'du -h --max-depth=1 "{{path}}" 2>/dev/null | sort -hr',
      flags: [
        { flag: '--max-depth=1', desc: 'Summarize immediate child directories only' },
        { flag: 'sort -hr', desc: 'Sort human-readable sizes largest first' }
      ]
    },
    powershell: {
      cmd: 'Get-ChildItem -Path "{{path}}" -Directory | ForEach-Object { $s = (Get-ChildItem $_.FullName -Recurse -File -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum; [PSCustomObject]@{ Folder = $_.Name; SizeMB = [math]::Round($s/1MB,2) } } | Sort-Object SizeMB -Descending',
      flags: [
        { flag: 'Measure-Object -Sum', desc: 'Sum byte lengths of all nested files per subfolder' },
        { flag: 'PSCustomObject', desc: 'Outputs structured table sorted by SizeMB' }
      ]
    }
  },
  {
    id: 'compress-archive',
    title: 'Create compressed archive (.tar.gz / .zip)',
    category: 'disk',
    risk: 'safe',
    description: 'Bundle and compress a folder into a portable archive file.',
    keywords: ['zip', 'tar', 'gzip', 'compress', 'bundle', 'backup'],
    params: [
      { key: 'source', label: 'Source folder', defaultValue: './project', placeholder: './logs' },
      { key: 'archive', label: 'Output base name', defaultValue: 'backup', placeholder: 'release-v1' }
    ],
    linux: {
      cmd: 'tar -czvf "{{archive}}.tar.gz" "{{source}}"',
      flags: [
        { flag: '-c', desc: 'Create a new archive' },
        { flag: '-z', desc: 'Compress using gzip' },
        { flag: '-v -f', desc: 'Verbose file list + target archive filename' }
      ]
    },
    powershell: {
      cmd: 'Compress-Archive -Path "{{source}}" -DestinationPath "{{archive}}.zip" -CompressionLevel Optimal -Force',
      flags: [
        { flag: '-CompressionLevel Optimal', desc: 'Best compression ratio' },
        { flag: '-Force', desc: 'Overwrite existing archive with the same name' }
      ]
    }
  },
  {
    id: 'extract-archive',
    title: 'Extract compressed archive (.tar.gz / .zip)',
    category: 'disk',
    risk: 'caution',
    description: 'Unpack an archive into a target destination directory.',
    keywords: ['unzip', 'untar', 'extract', 'decompress', 'unpack'],
    params: [
      { key: 'archive', label: 'Archive file', defaultValue: 'backup', placeholder: 'release-v1' },
      { key: 'dest', label: 'Destination', defaultValue: './extracted', placeholder: './out' }
    ],
    linux: {
      cmd: 'mkdir -p "{{dest}}" && tar -xzvf "{{archive}}.tar.gz" -C "{{dest}}"',
      flags: [
        { flag: '-x', desc: 'Extract files from archive' },
        { flag: '-C', desc: 'Change into destination directory before extracting' }
      ]
    },
    powershell: {
      cmd: 'Expand-Archive -Path "{{archive}}.zip" -DestinationPath "{{dest}}" -Force',
      flags: [
        { flag: '-DestinationPath', desc: 'Creates folder automatically if it does not exist' },
        { flag: '-Force', desc: 'Overwrite existing files in destination' }
      ]
    }
  },

  // ================= TEXT, LOGS & JSON =================
  {
    id: 'tail-follow-log',
    title: 'Watch a log file live (tail -f)',
    category: 'text',
    risk: 'safe',
    description: 'Show the last N lines of a file and stream new lines as they are written.',
    keywords: ['tail', 'follow', 'live log', 'watch file', 'stream log', 'monitor'],
    params: [
      { key: 'file', label: 'Log file', defaultValue: '/var/log/messages', placeholder: './app.log' },
      { key: 'lines', label: 'Initial lines', defaultValue: '40', placeholder: '25' }
    ],
    linux: {
      cmd: 'tail -n {{lines}} -F "{{file}}"',
      flags: [
        { flag: '-n', desc: 'Start by printing the last N lines' },
        { flag: '-F', desc: 'Follow by filename (survives log rotation, better than -f)' }
      ]
    },
    powershell: {
      cmd: 'Get-Content -Path "{{file}}" -Tail {{lines}} -Wait',
      flags: [
        { flag: '-Tail', desc: 'Read only the last N lines (fast on huge logs)' },
        { flag: '-Wait', desc: 'Keep reading new lines appended to the file' }
      ]
    }
  },
  {
    id: 'replace-text-file',
    title: 'Find & replace text in a file',
    category: 'text',
    risk: 'caution',
    description: 'Replace all occurrences of a string inside a file (creates a backup in Linux).',
    keywords: ['sed', 'replace', 'substitute', 'edit file', 'swap text'],
    params: [
      { key: 'find', label: 'Find text', defaultValue: 'localhost', placeholder: 'old_host' },
      { key: 'replace', label: 'Replace with', defaultValue: '127.0.0.1', placeholder: 'new_host' },
      { key: 'file', label: 'File path', defaultValue: './config.env', placeholder: './app.conf' }
    ],
    linux: {
      cmd: 'sed -i.bak "s|{{find}}|{{replace}}|g" "{{file}}"',
      flags: [
        { flag: '-i.bak', desc: 'Edit in-place while saving original as .bak' },
        { flag: 's|...|...|g', desc: 'Global substitute using | delimiter (safe for URLs/paths)' }
      ]
    },
    powershell: {
      cmd: '(Get-Content -Path "{{file}}" -Raw) -replace "{{find}}", "{{replace}}" | Set-Content -Path "{{file}}" -NoNewline',
      flags: [
        { flag: '-Raw', desc: 'Read entire file as a single string (preserves line breaks)' },
        { flag: '-NoNewline', desc: 'Avoid appending an extra trailing newline' }
      ]
    }
  },
  {
    id: 'pretty-print-json',
    title: 'Pretty-print & validate a JSON file',
    category: 'text',
    risk: 'safe',
    description: 'Parse and format a JSON file cleanly in the terminal.',
    keywords: ['jq', 'json', 'format json', 'parse json', 'pretty print'],
    params: [
      { key: 'file', label: 'JSON file', defaultValue: './package.json', placeholder: './response.json' }
    ],
    linux: {
      cmd: 'jq "." "{{file}}"',
      flags: [
        { flag: 'jq "."', desc: 'Identity filter: validates and syntax-highlights JSON' }
      ]
    },
    powershell: {
      cmd: 'Get-Content -Path "{{file}}" -Raw | ConvertFrom-Json | ConvertTo-Json -Depth 10',
      flags: [
        { flag: 'ConvertFrom-Json', desc: 'Parse JSON text into PowerShell objects' },
        { flag: '-Depth 10', desc: 'Prevent nested objects from being truncated at default depth 2' }
      ]
    }
  },
  {
    id: 'count-lines-words',
    title: 'Count lines, words & characters in a file',
    category: 'text',
    risk: 'safe',
    description: 'Quickly count total lines, words, and characters in a text file.',
    keywords: ['wc', 'line count', 'how many lines', 'measure'],
    params: [
      { key: 'file', label: 'File path', defaultValue: './data.csv', placeholder: './app.log' }
    ],
    linux: {
      cmd: 'wc -l -w -c "{{file}}"',
      flags: [
        { flag: '-l -w -c', desc: 'Print line count, word count, and byte count' }
      ]
    },
    powershell: {
      cmd: 'Get-Content -Path "{{file}}" | Measure-Object -Line -Word -Character',
      flags: [
        { flag: 'Measure-Object', desc: 'Counts lines, words, and characters across pipeline input' }
      ]
    }
  },
  {
    id: 'diff-two-files',
    title: 'Compare differences between two files',
    category: 'text',
    risk: 'safe',
    description: 'Show line-by-line additions and removals between two versions of a file.',
    keywords: ['diff', 'compare', 'changes', 'side by side'],
    params: [
      { key: 'fileA', label: 'Original file', defaultValue: './config.old', placeholder: 'a.txt' },
      { key: 'fileB', label: 'Updated file', defaultValue: './config.new', placeholder: 'b.txt' }
    ],
    linux: {
      cmd: 'diff -u --color=auto "{{fileA}}" "{{fileB}}"',
      flags: [
        { flag: '-u', desc: 'Unified diff format with 3 lines of surrounding context' }
      ]
    },
    powershell: {
      cmd: 'Compare-Object -ReferenceObject (Get-Content "{{fileA}}") -DifferenceObject (Get-Content "{{fileB}}")',
      flags: [
        { flag: '<= / =>', desc: 'Indicates whether line exists only in Reference (<=) or Difference (=>)' }
      ]
    }
  },
  {
    id: 'base64-encode-decode',
    title: 'Base64 encode a string',
    category: 'text',
    risk: 'safe',
    description: 'Encode credentials, tokens, or config strings to Base64 without trailing newlines.',
    keywords: ['base64', 'encode', 'secret', 'kubernetes secret', 'token'],
    params: [
      { key: 'text', label: 'Text to encode', defaultValue: 'hello-world', placeholder: 'user:pass' }
    ],
    linux: {
      cmd: 'printf "%s" "{{text}}" | base64 -w 0; echo',
      flags: [
        { flag: 'printf "%s"', desc: 'Avoids appending an unwanted newline before encoding' },
        { flag: '-w 0', desc: 'Disable line wrapping for single-line output' }
      ]
    },
    powershell: {
      cmd: '[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("{{text}}"))',
      flags: [
        { flag: 'UTF8.GetBytes', desc: 'Encodes string as standard UTF-8 bytes before Base64' }
      ]
    }
  },

  // ================= USERS & PERMISSIONS =================
  {
    id: 'make-script-executable',
    title: 'Make script executable / unblock downloaded script',
    category: 'permissions',
    risk: 'caution',
    description: 'Grant execute permission on Linux or remove Mark-of-the-Web block on Windows PowerShell.',
    keywords: ['chmod', '+x', 'unblock', 'permission denied', 'cannot be loaded', 'execution policy'],
    params: [
      { key: 'script', label: 'Script path', defaultValue: './deploy.sh', placeholder: './script.ps1' }
    ],
    linux: {
      cmd: 'chmod 750 "{{script}}"',
      flags: [
        { flag: '750', desc: 'Owner rwx (7), Group r-x (5), Others none (0) — safer than 777' }
      ]
    },
    powershell: {
      cmd: 'Unblock-File -Path "{{script}}"',
      flags: [
        { flag: 'Unblock-File', desc: 'Removes Zone.Identifier stream so downloaded .ps1 scripts can run' }
      ]
    }
  },
  {
    id: 'check-whoami-groups',
    title: 'Show current user, privileges & groups',
    category: 'permissions',
    risk: 'safe',
    description: 'Check your active user identity, group memberships, and admin/sudo elevation status.',
    keywords: ['whoami', 'id', 'groups', 'am i admin', 'sudo', 'privileges'],
    params: [],
    linux: {
      cmd: 'id && sudo -l 2>/dev/null | head -n 20',
      flags: [
        { flag: 'id', desc: 'Print UID, GID, and all supplementary group memberships' },
        { flag: 'sudo -l', desc: 'List commands your user is allowed to run via sudo' }
      ]
    },
    powershell: {
      cmd: 'whoami /groups /fo table; ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)',
      flags: [
        { flag: 'whoami /groups', desc: 'Display all security groups and SIDs for current token' },
        { flag: 'IsInRole(Administrator)', desc: 'Returns True if running in an elevated Admin shell' }
      ]
    }
  },
  {
    id: 'inspect-permissions',
    title: 'Inspect file permissions / ownership',
    category: 'permissions',
    risk: 'safe',
    description: 'View exact owner, group, ACLs, and SELinux context (on RHEL) for a file or folder.',
    keywords: ['acl', 'icacls', 'ls -l', 'selinux', 'owner', 'permissions'],
    params: [
      { key: 'path', label: 'File / Folder', defaultValue: '.', placeholder: '/var/www/html' }
    ],
    linux: {
      cmd: 'ls -laZ "{{path}}"',
      flags: [
        { flag: '-la', desc: 'Long listing including hidden dotfiles' },
        { flag: '-Z', desc: 'Show SELinux security context (RHEL/CentOS/Fedora)' }
      ]
    },
    powershell: {
      cmd: '(Get-Acl -Path "{{path}}").Access | Select-Object IdentityReference, FileSystemRights, AccessControlType',
      flags: [
        { flag: 'Get-Acl', desc: 'Read NTFS Access Control List entries cleanly' }
      ]
    }
  },
  {
    id: 'ps-execution-policy',
    title: 'Allow local PowerShell scripts / fix SELinux context',
    category: 'permissions',
    risk: 'caution',
    description: 'Restore SELinux labels on Linux or set CurrentUser RemoteSigned execution policy on PowerShell.',
    keywords: ['executionpolicy', 'remotesigned', 'restorecon', 'selinux', 'scripts disabled'],
    params: [
      { key: 'path', label: 'Linux target path', defaultValue: '/var/www/html', placeholder: '/etc/systemd/system' }
    ],
    linux: {
      cmd: 'sudo restorecon -Rv "{{path}}"',
      flags: [
        { flag: '-R', desc: 'Recursively restore default SELinux security contexts' },
        { flag: '-v', desc: 'Show each file whose context was corrected' }
      ]
    },
    powershell: {
      cmd: 'Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force',
      flags: [
        { flag: '-Scope CurrentUser', desc: 'No Admin required; applies only to your user profile' },
        { flag: 'RemoteSigned', desc: 'Allows local scripts while requiring signatures on downloaded ones' }
      ]
    }
  },

  // ================= GIT & WORKFLOWS =================
  {
    id: 'git-undo-last-commit',
    title: 'Undo last commit (keep changes staged)',
    category: 'git',
    risk: 'caution',
    description: 'Move HEAD back one commit while keeping all your file edits intact and staged.',
    keywords: ['git undo', 'uncommit', 'reset soft', 'wrong commit', 'rollback commit'],
    params: [],
    linux: {
      cmd: 'git reset --soft HEAD~1',
      flags: [
        { flag: '--soft', desc: 'Moves branch pointer back without touching staged changes or files' },
        { flag: 'HEAD~1', desc: 'One commit before current HEAD' }
      ]
    },
    powershell: {
      cmd: 'git reset --soft HEAD~1',
      flags: [
        { flag: '--soft', desc: 'Safe undo: preserves all working tree and index changes' }
      ]
    }
  },
  {
    id: 'git-clean-branches',
    title: 'Delete local branches already merged into main',
    category: 'git',
    risk: 'caution',
    description: 'Clean up stale local Git branches that have already been merged, skipping main/master.',
    keywords: ['prune branches', 'delete merged', 'cleanup git', 'old branches'],
    params: [
      { key: 'main', label: 'Base branch', defaultValue: 'main', placeholder: 'master' }
    ],
    linux: {
      cmd: 'git branch --merged "{{main}}" | grep -Ev "(^\\*|{{main}}|master|develop)" | xargs -r git branch -d',
      flags: [
        { flag: '--merged', desc: 'List only branches fully merged into base branch' },
        { flag: '-d', desc: 'Safe delete (refuses to delete unmerged work)' }
      ]
    },
    powershell: {
      cmd: 'git branch --merged "{{main}}" | ForEach-Object { $_.Trim() } | Where-Object { $_ -and $_ -notmatch "^(\\*|{{main}}|master|develop)$" } | ForEach-Object { git branch -d $_ }',
      flags: [
        { flag: 'Where-Object', desc: 'Excludes current branch (*) and protected branches' },
        { flag: 'git branch -d', desc: 'Safely deletes merged local branches' }
      ]
    }
  },
  {
    id: 'git-search-history',
    title: 'Search Git commit history for a code string',
    category: 'git',
    risk: 'safe',
    description: 'Find which commit added or removed a specific function, variable, or line of code.',
    keywords: ['pickaxe', 'git log -S', 'who deleted', 'when was added', 'blame history'],
    params: [
      { key: 'code', label: 'Code string', defaultValue: 'API_KEY', placeholder: 'handleAuth' }
    ],
    linux: {
      cmd: 'git log -S "{{code}}" --oneline -p',
      flags: [
        { flag: '-S', desc: 'Pickaxe search: commits that changed the occurrence count of string' },
        { flag: '-p', desc: 'Show the actual patch diff for each matching commit' }
      ]
    },
    powershell: {
      cmd: 'git log -S "{{code}}" --oneline -p',
      flags: [
        { flag: '-S', desc: 'Finds commits that introduced or deleted the exact string' }
      ]
    }
  },
  {
    id: 'git-stash-named',
    title: 'Stash uncommitted work with a message',
    category: 'git',
    risk: 'safe',
    description: 'Temporarily shelve both tracked and untracked changes under a memorable label.',
    keywords: ['stash', 'save work', 'switch branch', 'untracked', 'wip'],
    params: [
      { key: 'msg', label: 'Stash label', defaultValue: 'wip-feature', placeholder: 'before-rebase' }
    ],
    linux: {
      cmd: 'git stash push -u -m "{{msg}}"',
      flags: [
        { flag: '-u', desc: 'Include untracked (newly created) files in the stash' },
        { flag: '-m', desc: 'Attach a human-readable label for git stash list' }
      ]
    },
    powershell: {
      cmd: 'git stash push -u -m "{{msg}}"',
      flags: [
        { flag: '-u -m', desc: 'Saves tracked + untracked files with a clear label' }
      ]
    }
  },
  {
    id: 'git-discard-all',
    title: 'Discard all uncommitted local changes',
    category: 'git',
    risk: 'destructive',
    description: 'Reset tracked files to HEAD and wipe untracked files/folders (irreversible).',
    keywords: ['git reset hard', 'wipe changes', 'clean repo', 'revert everything'],
    params: [],
    linux: {
      cmd: 'git reset --hard HEAD && git clean -fd',
      flags: [
        { flag: 'reset --hard', desc: 'Discard all uncommitted edits to tracked files' },
        { flag: 'clean -fd', desc: 'Force-delete untracked files (-f) and directories (-d)' }
      ]
    },
    powershell: {
      cmd: 'git reset --hard HEAD; git clean -fd',
      flags: [
        { flag: 'reset --hard', desc: 'Reverts tracked files to last commit' },
        { flag: 'clean -fd', desc: 'Removes all untracked files and directories' }
      ]
    }
  },

  // ================= DOCKER & CONTAINERS =================
  {
    id: 'docker-ps-clean',
    title: 'List running containers (compact table)',
    category: 'docker',
    risk: 'safe',
    description: 'Show container names, status, images, and mapped ports without wide horizontal wrapping.',
    keywords: ['docker ps', 'containers', 'running containers', 'podman'],
    params: [],
    linux: {
      cmd: 'docker ps --format "table {{.Names}}\\t{{.Status}}\\t{{.Ports}}"',
      flags: [
        { flag: '--format', desc: 'Go template for clean aligned columns' }
      ]
    },
    powershell: {
      cmd: 'docker ps --format "table {{.Names}}`t{{.Status}}`t{{.Ports}}"',
      flags: [
        { flag: '`t', desc: 'PowerShell backtick tab escape inside double quotes' }
      ]
    }
  },
  {
    id: 'docker-exec-shell',
    title: 'Open interactive shell inside a container',
    category: 'docker',
    risk: 'safe',
    description: 'Attach a live bash (or sh fallback) terminal session inside a running container.',
    keywords: ['docker exec', 'bash in container', 'debug container', 'enter container'],
    params: [
      { key: 'container', label: 'Container', defaultValue: 'app-web', placeholder: 'postgres' }
    ],
    linux: {
      cmd: 'docker exec -it "{{container}}" sh -c "command -v bash >/dev/null && exec bash || exec sh"',
      flags: [
        { flag: '-i -t', desc: 'Interactive stdin + pseudo-TTY terminal allocation' },
        { flag: 'bash || sh', desc: 'Automatically falls back to sh on Alpine containers' }
      ]
    },
    powershell: {
      cmd: 'docker exec -it "{{container}}" sh -c "command -v bash >/dev/null && exec bash || exec sh"',
      flags: [
        { flag: '-it', desc: 'Interactive terminal attached to the container' }
      ]
    }
  },
  {
    id: 'docker-logs-tail',
    title: 'Stream container logs with timestamps',
    category: 'docker',
    risk: 'safe',
    description: 'Tail the last N lines of a Docker container and follow new output live.',
    keywords: ['docker logs', 'container output', 'debug', 'tail container'],
    params: [
      { key: 'container', label: 'Container', defaultValue: 'app-web', placeholder: 'api' },
      { key: 'lines', label: 'Last lines', defaultValue: '100', placeholder: '50' }
    ],
    linux: {
      cmd: 'docker logs -f -t --tail {{lines}} "{{container}}"',
      flags: [
        { flag: '-f', desc: 'Follow live log stream' },
        { flag: '-t', desc: 'Show RFC3339 timestamps per line' },
        { flag: '--tail', desc: 'Start with last N lines only' }
      ]
    },
    powershell: {
      cmd: 'docker logs -f -t --tail {{lines}} "{{container}}"',
      flags: [
        { flag: '-f -t --tail', desc: 'Follow live output with timestamps' }
      ]
    }
  },
  {
    id: 'docker-prune-all',
    title: 'Reclaim disk space from unused Docker resources',
    category: 'docker',
    risk: 'destructive',
    description: 'Delete all stopped containers, unused networks, dangling images, and build cache.',
    keywords: ['docker clean', 'prune', 'disk full docker', 'reclaim space'],
    params: [],
    linux: {
      cmd: 'docker system prune -af --volumes',
      flags: [
        { flag: '-a', desc: 'Remove all unused images, not just dangling ones' },
        { flag: '-f', desc: 'Skip interactive confirmation prompt' },
        { flag: '--volumes', desc: 'Also remove anonymous unused volumes (destructive)' }
      ]
    },
    powershell: {
      cmd: 'docker system prune -af --volumes',
      flags: [
        { flag: '-af --volumes', desc: 'Removes all unused images, containers, networks, and volumes' }
      ]
    }
  },

  // ================= PACKAGES & UPDATES =================
  {
    id: 'pkg-upgrade-all',
    title: 'Upgrade all installed system packages',
    category: 'packages',
    risk: 'caution',
    description: 'Update all OS/app packages cleanly (DNF on RHEL/Fedora or Winget on Windows).',
    keywords: ['update', 'upgrade', 'winget', 'dnf', 'apt', 'patch system'],
    params: [],
    linux: {
      cmd: 'sudo dnf upgrade --refresh -y',
      flags: [
        { flag: '--refresh', desc: 'Force repository metadata refresh before upgrading' },
        { flag: '-y', desc: 'Auto-confirm package transactions (use apt update && apt upgrade -y on Debian/Ubuntu)' }
      ]
    },
    powershell: {
      cmd: 'winget upgrade --all --accept-source-agreements --accept-package-agreements',
      flags: [
        { flag: '--all', desc: 'Upgrade every package with an available update' },
        { flag: '--accept-*-agreements', desc: 'Non-interactive agreement acceptance' }
      ]
    }
  },
  {
    id: 'pkg-search-install',
    title: 'Search for an installable package',
    category: 'packages',
    risk: 'safe',
    description: 'Search configured package repositories for a tool or library by keyword.',
    keywords: ['install', 'find package', 'winget search', 'dnf search', 'apt search'],
    params: [
      { key: 'pkg', label: 'Package', defaultValue: 'ripgrep', placeholder: 'jq' }
    ],
    linux: {
      cmd: 'dnf search "{{pkg}}"',
      flags: [
        { flag: 'dnf search', desc: 'Matches package names and summaries (use apt-cache search on Ubuntu)' }
      ]
    },
    powershell: {
      cmd: 'winget search "{{pkg}}"',
      flags: [
        { flag: 'winget search', desc: 'Queries Windows Package Manager catalog and displays exact Package IDs' }
      ]
    }
  },

  // ================= AUTOMATION & ONE-LINERS =================
  {
    id: 'quick-http-server',
    title: 'Serve current folder over local HTTP',
    category: 'automation',
    risk: 'safe',
    description: 'Spin up an instant zero-config local web server for static files on any port.',
    keywords: ['http server', 'serve folder', 'localhost', 'python server', 'static server'],
    params: [
      { key: 'port', label: 'Port', defaultValue: '8000', placeholder: '8080' }
    ],
    linux: {
      cmd: 'python3 -m http.server {{port}} --bind 127.0.0.1',
      flags: [
        { flag: '--bind 127.0.0.1', desc: 'Restrict to localhost only (prevents exposing LAN)' }
      ]
    },
    powershell: {
      cmd: 'python -m http.server {{port}} --bind 127.0.0.1',
      flags: [
        { flag: '--bind 127.0.0.1', desc: 'Bind strictly to loopback interface' }
      ]
    }
  },
  {
    id: 'watch-repeat-command',
    title: 'Run a command repeatedly every N seconds',
    category: 'automation',
    risk: 'safe',
    description: 'Poll a command on a fixed interval to monitor live changes without manual re-runs.',
    keywords: ['watch', 'loop', 'poll', 'repeat', 'monitor every'],
    params: [
      { key: 'sec', label: 'Interval (sec)', defaultValue: '2', placeholder: '5' },
      { key: 'cmd', label: 'Command', defaultValue: 'df -h', placeholder: 'git status -s' }
    ],
    linux: {
      cmd: 'watch -n {{sec}} -d "{{cmd}}"',
      flags: [
        { flag: '-n', desc: 'Refresh interval in seconds' },
        { flag: '-d', desc: 'Highlight differences between consecutive updates' }
      ]
    },
    powershell: {
      cmd: 'while ($true) { Clear-Host; Get-Date; {{cmd}}; Start-Sleep -Seconds {{sec}} }',
      flags: [
        { flag: 'Clear-Host', desc: 'Clears screen each cycle like Linux watch' },
        { flag: 'Start-Sleep', desc: 'Pauses N seconds between iterations (Ctrl+C to stop)' }
      ]
    }
  },
  {
    id: 'measure-command-time',
    title: 'Benchmark execution time of a command',
    category: 'automation',
    risk: 'safe',
    description: 'Measure how long a script, build, or query takes to execute.',
    keywords: ['time', 'benchmark', 'speed', 'performance', 'duration', 'measure-command'],
    params: [
      { key: 'cmd', label: 'Command', defaultValue: 'sleep 1', placeholder: 'npm run build' }
    ],
    linux: {
      cmd: 'time {{cmd}}',
      flags: [
        { flag: 'real / user / sys', desc: 'Reports wall-clock, user CPU, and kernel CPU time' }
      ]
    },
    powershell: {
      cmd: '(Measure-Command { {{cmd}} }).TotalSeconds',
      flags: [
        { flag: 'Measure-Command', desc: 'Executes scriptblock and returns a TimeSpan object' },
        { flag: 'TotalSeconds', desc: 'Prints exact elapsed wall-clock seconds' }
      ]
    }
  },
  {
    id: 'generate-random-secret',
    title: 'Generate a cryptographically secure secret key',
    category: 'automation',
    risk: 'safe',
    description: 'Create a high-entropy 32-byte hex or Base64 secret suitable for API keys or JWTs.',
    keywords: ['password', 'secret', 'token', 'random', 'jwt', 'openssl rand'],
    params: [
      { key: 'bytes', label: 'Bytes', defaultValue: '32', placeholder: '32' }
    ],
    linux: {
      cmd: 'openssl rand -hex {{bytes}}',
      flags: [
        { flag: 'rand -hex', desc: 'Cryptographically secure CSPRNG hex output (2x bytes in chars)' }
      ]
    },
    powershell: {
      cmd: '$b = New-Object byte[] {{bytes}}; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); ([BitConverter]::ToString($b) -replace "-","").ToLower()',
      flags: [
        { flag: 'RandomNumberGenerator', desc: '.NET CSPRNG cryptographically secure random bytes' }
      ]
    }
  }
];

window.DEFAULT_PLAYBOOKS = [
  {
    id: 'pb-port-rescue',
    title: 'Unblock a Stuck Local Port',
    description: 'Find what process is hogging a dev port, inspect it, and kill it cleanly.',
    params: [
      { key: 'port', label: 'Port', defaultValue: '3000' }
    ],
    steps: [
      {
        title: '1. Identify the PID listening on the port',
        linux: 'sudo ss -tulpn | grep ":{{port}}\\b"',
        powershell: 'Get-NetTCPConnection -LocalPort {{port}} -ErrorAction SilentlyContinue | Select-Object LocalPort, State, OwningProcess, @{Name="Process";Expression={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}}'
      },
      {
        title: '2. Terminate the process holding the port',
        linux: 'sudo fuser -k {{port}}/tcp',
        powershell: 'Get-NetTCPConnection -LocalPort {{port}} -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }'
      },
      {
        title: '3. Verify the port is now free',
        linux: 'sudo ss -tulpn | grep ":{{port}}\\b" || echo "Port {{port}} is free"',
        powershell: 'if (-not (Get-NetTCPConnection -LocalPort {{port}} -ErrorAction SilentlyContinue)) { "Port {{port}} is free" }'
      }
    ]
  },
  {
    id: 'pb-service-triage',
    title: 'Triage a Failing Service',
    description: 'Check status, inspect recent crash logs, restart, and confirm healthy state.',
    params: [
      { key: 'service', label: 'Service name', defaultValue: 'nginx' }
    ],
    steps: [
      {
        title: '1. Check current service state',
        linux: 'systemctl status "{{service}}" --no-pager',
        powershell: 'Get-Service -Name "{{service}}" | Select-Object Name, Status, StartType'
      },
      {
        title: '2. Inspect last 40 log entries for errors',
        linux: 'sudo journalctl -u "{{service}}" -n 40 --no-pager',
        powershell: 'Get-WinEvent -LogName System -MaxEvents 40 | Where-Object { $_.Message -like "*{{service}}*" } | Select-Object TimeCreated, LevelDisplayName, Message'
      },
      {
        title: '3. Restart service and confirm active',
        linux: 'sudo systemctl restart "{{service}}" && systemctl is-active "{{service}}"',
        powershell: 'Restart-Service -Name "{{service}}" -PassThru'
      }
    ]
  },
  {
    id: 'pb-disk-audit',
    title: 'Disk Space Rescue Audit',
    description: 'Check volume capacity, pinpoint the largest folders, and locate top individual files.',
    params: [
      { key: 'path', label: 'Target path', defaultValue: '.' }
    ],
    steps: [
      {
        title: '1. Check overall drive usage',
        linux: 'df -hT -x tmpfs -x devtmpfs',
        powershell: 'Get-PSDrive -PSProvider FileSystem | Select-Object Name, @{Name="UsedGB";Expression={[math]::Round($_.Used/1GB,2)}}, @{Name="FreeGB";Expression={[math]::Round($_.Free/1GB,2)}}'
      },
      {
        title: '2. Rank immediate subfolders by size',
        linux: 'du -h --max-depth=1 "{{path}}" 2>/dev/null | sort -hr | head -n 15',
        powershell: 'Get-ChildItem -Path "{{path}}" -Directory | ForEach-Object { $s = (Get-ChildItem $_.FullName -Recurse -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum; [PSCustomObject]@{ Folder=$_.Name; SizeMB=[math]::Round($s/1MB,2) } } | Sort-Object SizeMB -Descending | Select-Object -First 15'
      },
      {
        title: '3. List top 15 individual largest files',
        linux: 'find "{{path}}" -type f -printf "%s\\t%p\\n" 2>/dev/null | sort -rn | head -n 15 | numfmt --field=1 --to=iec',
        powershell: 'Get-ChildItem -Path "{{path}}" -File -Recurse -ErrorAction SilentlyContinue | Sort-Object Length -Descending | Select-Object -First 15 FullName, @{Name="SizeMB";Expression={[math]::Round($_.Length/1MB,2)}}'
      }
    ]
  },
  {
    id: 'pb-ssh-key',
    title: 'Generate & Copy an Ed25519 SSH Key',
    description: 'Create a modern Ed25519 SSH keypair and copy the public key to your clipboard.',
    params: [
      { key: 'email', label: 'Comment / Email', defaultValue: 'you@example.com' }
    ],
    steps: [
      {
        title: '1. Generate Ed25519 keypair',
        linux: 'ssh-keygen -t ed25519 -C "{{email}}" -f ~/.ssh/id_ed25519',
        powershell: 'ssh-keygen -t ed25519 -C "{{email}}" -f "$HOME\\.ssh\\id_ed25519"'
      },
      {
        title: '2. Copy public key to clipboard (or print)',
        linux: 'cat ~/.ssh/id_ed25519.pub',
        powershell: 'Get-Content "$HOME\\.ssh\\id_ed25519.pub" | Set-Clipboard; Get-Content "$HOME\\.ssh\\id_ed25519.pub"'
      },
      {
        title: '3. Test SSH authentication to GitHub',
        linux: 'ssh -T git@github.com',
        powershell: 'ssh -T git@github.com'
      }
    ]
  },
  {
    id: 'pb-docker-debug',
    title: 'Debug a Crashing Docker Container',
    description: 'Check exit status, inspect recent logs, verify environment/ports, and shell in.',
    params: [
      { key: 'container', label: 'Container', defaultValue: 'app-web' }
    ],
    steps: [
      {
        title: '1. Inspect container state & exit code',
        linux: 'docker inspect "{{container}}" --format "Status={{.State.Status}} ExitCode={{.State.ExitCode}} OOM={{.State.OOMKilled}}"',
        powershell: 'docker inspect "{{container}}" --format "Status={{.State.Status}} ExitCode={{.State.ExitCode}} OOM={{.State.OOMKilled}}"'
      },
      {
        title: '2. View last 80 log lines with timestamps',
        linux: 'docker logs -t --tail 80 "{{container}}"',
        powershell: 'docker logs -t --tail 80 "{{container}}"'
      },
      {
        title: '3. Open an interactive shell inside the container',
        linux: 'docker exec -it "{{container}}" sh -c "command -v bash >/dev/null && exec bash || exec sh"',
        powershell: 'docker exec -it "{{container}}" sh -c "command -v bash >/dev/null && exec bash || exec sh"'
      }
    ]
  }
];
