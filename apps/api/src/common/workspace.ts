import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { DEFAULT_WORKSPACE_ID } from "@avs/domain";

/**
 * TẠM THỜI: lấy workspace từ header x-workspace-id.
 * Giai đoạn 2 (S8): thay bằng workspace của người dùng đã đăng nhập (Better Auth).
 */
export const WorkspaceId = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const req = ctx.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>();
  return req.headers["x-workspace-id"] || DEFAULT_WORKSPACE_ID;
});
