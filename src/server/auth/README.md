# src/server/auth/ · M7

| Archivo | Contrato |
|---|---|
| `session.ts` | `createSession(user)`, `readSession()`, `destroySession()`. JWT HS256 con `jose`, cookie `rs_session` httpOnly, secure, sameSite=lax, 12 h |
| `password.ts` | `hashPassword()`, `verifyPassword()` con `bcryptjs` costo 10 |
| `require-role.ts` | `requireRole(roles: Role[]): Promise<SessionUser>`. Relee el usuario en la BD (activo). Lanza `ApiError(401/403)`. En páginas, redirige a `/login` o muestra 403 |

Ver matriz de permisos en `docs/specs/M7-roles.md`. El `proxy.ts` de la raíz de `src/` solo redirige; nunca confíes en él para autorizar.
