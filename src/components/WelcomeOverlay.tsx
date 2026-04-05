'use client';

import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/lib/utils';
import { Code2, Braces, Database, FileCode2, Palette, Type } from 'lucide-react';

const SAMPLES = [
  {
    label: 'JavaScript',
    lang: 'javascript',
    icon: FileCode2,
    code: `function fibonacci(n) {
  if (n <= 1) return n;
  const dp = [0, 1];
  for (let i = 2; i <= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2];
  }
  return dp[n];
}

console.log(fibonacci(10));`,
  },
  {
    label: 'JSON',
    lang: 'json',
    icon: Braces,
    code: `{"users":[{"id":1,"name":"Alice Johnson","email":"alice@example.com","roles":["admin","editor"],"settings":{"theme":"dark","notifications":true}},{"id":2,"name":"Bob Smith","email":"bob@example.com","roles":["viewer"],"settings":{"theme":"light","notifications":false}}],"meta":{"total":2,"page":1}}`,
  },
  {
    label: 'SQL',
    lang: 'sql',
    icon: Database,
    code: `select u.id, u.name, u.email, count(o.id) as order_count, sum(o.total) as total_spent from users u left join orders o on u.id = o.user_id where u.created_at >= '2024-01-01' group by u.id, u.name, u.email having count(o.id) > 0 order by total_spent desc limit 20;`,
  },
  {
    label: 'HTML',
    lang: 'html',
    icon: Code2,
    code: `<html><head><title>Hello</title><style>body{font-family:sans-serif;margin:0;padding:20px;background:#f5f5f5}.card{background:white;border-radius:8px;padding:24px;box-shadow:0 2px 8px rgba(0,0,0,.1)}</style></head><body><div class="card"><h1>Hello World</h1><p>Welcome to ScapWeb Code Formatter</p></div></body></html>`,
  },
  {
    label: 'CSS',
    lang: 'css',
    icon: Palette,
    code: `.container{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);padding:2rem}.card{background:white;border-radius:12px;padding:2rem;box-shadow:0 20px 60px rgba(0,0,0,.15);max-width:480px;width:100%}.title{font-size:1.5rem;font-weight:700;color:#1a1a2e;margin-bottom:0.5rem}`,
  },
  {
    label: 'TypeScript',
    lang: 'typescript',
    icon: Type,
    code: `interface User {id:number;name:string;email:string;role:'admin'|'user'|'viewer'}
type ApiResponse<T>={data:T;status:number;message:string}
async function fetchUsers():Promise<ApiResponse<User[]>>{const response=await fetch('/api/users');if(!response.ok){throw new Error(\`HTTP error: \${response.status}\`)}return response.json()}
fetchUsers().then(res=>console.log(res.data)).catch(err=>console.error(err));`,
  },
];

export default function WelcomeOverlay() {
  const { code, setCode, setLanguage, isDarkMode: dl } = useEditorStore();

  if (code.trim()) return null;

  const handleSample = (lang: string, sampleCode: string) => {
    setLanguage(lang);
    setCode(sampleCode);
  };

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
      <div className="flex flex-col items-center gap-6 max-w-lg px-6 pointer-events-auto">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#1f6feb]">
            <Code2 size={22} className="text-white" />
          </div>
          <div>
            <h2 className={cn('text-lg font-bold', dl ? 'text-[#e6edf3]' : 'text-[#24292f]')}>
              Welcome to ScapWeb
            </h2>
            <p className={cn('text-sm', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
              Paste your code or try a sample below
            </p>
          </div>
        </div>

        {/* Sample buttons */}
        <div className="grid grid-cols-3 gap-2 w-full">
          {SAMPLES.map(s => (
            <button
              key={s.lang}
              onClick={() => handleSample(s.lang, s.code)}
              className={cn(
                'flex flex-col items-center gap-1.5 px-3 py-3 rounded-lg text-sm font-medium transition-all',
                dl
                  ? 'bg-[#161b22] border border-[#30363d] text-[#e6edf3] hover:bg-[#21262d] hover:border-[#8b949e]'
                  : 'bg-white border border-[#d0d7de] text-[#24292f] hover:bg-[#f6f8fa] hover:border-[#8c959f]'
              )}
            >
              <s.icon size={18} className={dl ? 'text-[#58a6ff]' : 'text-[#0969da]'} />
              {s.label}
            </button>
          ))}
        </div>

        {/* Hint */}
        <p className={cn('text-xs text-center', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>
          Supports 30+ languages &bull; Beautify &bull; Minify &bull; Diff &bull; Export as image
        </p>
      </div>
    </div>
  );
}
