import type { Theme } from '@shlinkio/shlink-frontend-kit';
import { BRAND_COLOR_LM, getSystemPreferredTheme } from '@shlinkio/shlink-frontend-kit';
import { useEffect, useState } from 'react';
import type { LinksFunction, LoaderFunctionArgs, MetaFunction } from 'react-router';
import { data, Links, Meta, Outlet, Scripts } from 'react-router';
import type { Route } from './+types/root';
import { AuthHelper } from './auth/auth-helper.server';
import { SessionProvider } from './auth/session-context';
import { MainHeader } from './common/MainHeader';
import { serverContainer } from './container/container.server';
import { forkEmMiddleware } from './middleware/fork-em-middleware.server';
import type { RouteComponentProps } from './routes/types';
import { SettingsService } from './settings/SettingsService.server';
import './tailwind.css';

const BASE_PATH = (import.meta.env.VITE_SHLINK_DASHBOARD_BASE_PATH || '').replace(/\/$/, '');

export const middleware = [forkEmMiddleware];

export async function loader(
  { request }: LoaderFunctionArgs,
  settingsService: SettingsService = serverContainer[SettingsService.name],
  authHelper: AuthHelper = serverContainer[AuthHelper.name],
) {
  const { pathname } = new URL(request.url);

  let cleanPathname = BASE_PATH && pathname.startsWith(BASE_PATH)
    ? pathname.slice(BASE_PATH.length)
    : pathname;

  if (!cleanPathname) {
    cleanPathname = '/';
  } else if (!cleanPathname.startsWith('/')) {
    cleanPathname = `/${cleanPathname}`;
  }

  const isPublicRoute = ['/login', '/logout', '/'].includes(cleanPathname);

  const sessionData = await (isPublicRoute
    ? authHelper.getSession(request)
    // For non-public routes, redirect to login route
    : authHelper.getSession(request, `/login?${new URLSearchParams({ 'redirect-to': pathname })}`)
  );

  const settings = sessionData && (await settingsService.userSettings(sessionData.publicId));
  const sessionCookie = await authHelper.refreshSessionExpiration(request);

  return data(
    { sessionData, settings },
    sessionCookie ? {
      headers: { 'Set-Cookie': sessionCookie },
    } : undefined,
  );
}

export default function App({ loaderData }: RouteComponentProps<Route.ComponentProps>) {
  const { sessionData, settings } = loaderData;
  const [systemPreferredTheme, setSystemPreferredTheme] = useState<Theme>('light');

  useEffect(() => {
    // This check does not make sense in the server, so doing in useEffect to make sure it is run in the browser
    setSystemPreferredTheme(getSystemPreferredTheme());
  }, []);

  return (
    <html lang="en" data-theme={settings?.ui?.theme ?? systemPreferredTheme}>
      <head>
        <title>Shlink dashboard</title>
        <Meta />
        <Links />
      </head>
      <body>
        <SessionProvider value={sessionData ?? null}>
          <MainHeader />
          <div className="min-h-screen flex flex-col pt-(--header-height)">
            <Outlet />
          </div>
          <Scripts />
        </SessionProvider>
      </body>
    </html>
  );
}

export const links: LinksFunction = () => [
  // Standard favicons
  { rel: 'icon', type: 'image/x-icon', href: `${BASE_PATH}/favicon.ico` },
  { rel: 'icon', type: 'image/svg+xml', href: `${BASE_PATH}/favicon.svg`, sizes: 'any' },
  { rel: 'icon', type: 'image/png', href: `${BASE_PATH}/favicon.png` },
  { rel: 'icon', type: 'image/gif', href: `${BASE_PATH}/favicon.gif` },
  // Apple Touch Icons
  ...[
    '16x16', '24x24', '32x32', '40x40', '48x48', '60x60', '64x64', '72x72',
    '76x76', '96x96', '114x114', '120x120', '128x128', '144x144', '150x150',
    '152x152', '160x160', '167x167', '180x180', '192x192', '196x196', '228x228',
    '256x256', '310x310', '384x384', '512x512', '1024x1024',
  ].map((size) => ({
    rel: 'apple-touch-icon',
    sizes: size,
    href: `${BASE_PATH}/icons/icon-${size}.png`,
  })),
  // Normal icons
  ...[
    '1024x1024', '512x512', '384x384', '310x310', '256x256', '228x228',
    '196x196', '192x192', '180x180', '167x167', '160x160', '152x152',
    '150x150', '144x144', '128x128', '120x120', '114x114', '96x96',
    '76x76', '72x72', '64x64', '60x60', '48x48', '40x40', '32x32', '24x24', '16x16',
  ].map((size) => ({
    rel: 'icon',
    type: 'image/png',
    sizes: size,
    href: `${BASE_PATH}/icons/icon-${size}.png`,
  })),
];

export const meta: MetaFunction = () => [
  { charSet: 'utf-8' },
  { name: 'viewport', content: 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no' },
  { name: 'theme-color', content: BRAND_COLOR_LM },

  // MS icons matching the subpath
  { name: 'msapplication-TileImage', content: `${BASE_PATH}/icons/icon-144x144.png` },
  { name: 'msapplication-square70x70logo', content: `${BASE_PATH}/icons/icon-70x70.png` },
  { name: 'msapplication-square144x144logo', content: `${BASE_PATH}/icons/icon-144x144.png` },
  { name: 'msapplication-square150x150logo', content: `${BASE_PATH}/icons/icon-150x150.png` },
  { name: 'msapplication-square310x310logo', content: `${BASE_PATH}/icons/icon-310x310.png` },
];
