import { Sun, Moon, ShieldAlert, Heart } from 'lucide-react';
import { useEffect } from 'react';
import { useUi } from '@/stores/ui';
import { Button } from '@/components/ui/button';

export function AppHeader({ favoriteCount }: { favoriteCount: number }) {
  const theme = useUi((s) => s.theme);
  const setTheme = useUi((s) => s.setTheme);
  const allowSensitive = useUi((s) => s.allowSensitive);
  const setAllowSensitive = useUi((s) => s.setAllowSensitive);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1680px] items-center gap-3 px-6">
        <div className="flex items-baseline gap-2">
          <span className="text-[16px] font-semibold tracking-tight">衣姿</span>
          <span className="text-[11px] text-[var(--mu)]">PoseWear · 姿势与服装参考</span>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <span className="mr-1 hidden items-center gap-1 text-[11px] text-[var(--mu)] sm:flex">
            <Heart className="size-3.5" />
            {favoriteCount}
          </span>

          <Button
            size="sm"
            variant={allowSensitive ? 'solid' : 'ghost'}
            onClick={() => {
              if (allowSensitive) return setAllowSensitive(false);
              const ok = window.confirm('开启后将显示成人向分类素材，请确认你已满 18 岁。');
              if (ok) setAllowSensitive(true);
            }}
            aria-pressed={allowSensitive}
          >
            <ShieldAlert className="size-4" />
            内容分级
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            aria-label={theme === 'light' ? '切换到暗色' : '切换到亮色'}
          >
            {theme === 'light' ? <Moon className="size-4" /> : <Sun className="size-4" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
