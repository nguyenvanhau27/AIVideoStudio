import type {
  AssetItem,
  ProductItem,
  ProjectItem,
  ScriptOptionItem,
  UserSession,
} from "./types";

export const MOCK_WORKSPACE_ID = "ws-hoamai-01";

export const MOCK_SESSION: UserSession = {
  id: "user-01",
  email: "lan.nguyen@email.com",
  displayName: "Nguyễn Thị Lan",
  workspaceId: MOCK_WORKSPACE_ID,
  workspaceName: "Cửa hàng Hoa Mai",
};

export const MOCK_PRODUCTS: ProductItem[] = [
  {
    id: "prod-01",
    workspaceId: MOCK_WORKSPACE_ID,
    name: "Bình giữ nhiệt inox 316 Hoa Mai 750ml",
    priceVnd: 249000,
    offer: "Giảm 20% + Freeship đơn hôm nay",
    facts: [
      "Ruột inox 316 an toàn thực phẩm, không gỉ sét",
      "Giữ nóng 12 giờ, giữ lạnh lên đến 24 giờ",
      "Nắp bật chống tràn 360 độ, kèm quai xách tiện lợi",
      "Dung tích 750ml vừa hộc đựng nước ô tô và balo",
    ],
    createdAt: "2026-12-20T08:30:00.000Z",
  },
  {
    id: "prod-02",
    workspaceId: MOCK_WORKSPACE_ID,
    name: "Túi tote vải canvas dày dặn chống thấm nhẹ",
    priceVnd: 159000,
    offer: "Mua 2 tặng 1 móc khóa thêu tên",
    facts: [
      "Vải canvas 16oz đứng phom, giặt máy không xù lông",
      "Đựng vừa laptop 15.6 inch và tài liệu A4",
      "Có khóa kéo miệng túi và ngăn nhỏ đựng ví, điện thoại",
    ],
    createdAt: "2026-12-22T14:15:00.000Z",
  },
  {
    id: "prod-03",
    workspaceId: MOCK_WORKSPACE_ID,
    name: "Trà hoa cúc đường phèn mật ong gói 15 viên",
    priceVnd: 115000,
    offer: "Tặng kèm bình pha thủy tinh cho đơn từ 2 hộp",
    facts: [
      "Hoa cúc vàng sấy lạnh giữ nguyên hương thơm tự nhiên",
      "Kết hợp đường phèn mật ong nguyên chất, vị ngọt thanh",
      "Đóng gói từng viên riêng lẻ, pha 3 phút là dùng được",
    ],
    createdAt: "2026-12-25T09:00:00.000Z",
  },
];

export const MOCK_ASSETS: AssetItem[] = [
  {
    id: "ast-01",
    workspaceId: MOCK_WORKSPACE_ID,
    productId: "prod-01",
    kind: "image",
    fileName: "binh-giu-nhiet-tong-quan.jpg",
    url: "/placeholder-product-1.jpg",
    position: 0,
    createdAt: "2026-12-20T08:35:00.000Z",
  },
  {
    id: "ast-02",
    workspaceId: MOCK_WORKSPACE_ID,
    productId: "prod-01",
    kind: "image",
    fileName: "binh-giu-nhiet-nap-chong-tran.jpg",
    url: "/placeholder-product-2.jpg",
    position: 1,
    createdAt: "2026-12-20T08:36:00.000Z",
  },
  {
    id: "ast-03",
    workspaceId: MOCK_WORKSPACE_ID,
    productId: "prod-01",
    kind: "image",
    fileName: "binh-giu-nhiet-ruot-inox.jpg",
    url: "/placeholder-product-3.jpg",
    position: 2,
    createdAt: "2026-12-20T08:37:00.000Z",
  },
  {
    id: "ast-04",
    workspaceId: MOCK_WORKSPACE_ID,
    productId: "prod-02",
    kind: "image",
    fileName: "tui-tote-canvas-deo-vai.jpg",
    url: "/placeholder-product-4.jpg",
    position: 0,
    createdAt: "2026-12-22T14:20:00.000Z",
  },
];

export function buildMockScripts(product: ProductItem): ScriptOptionItem[] {
  const f0 = product.facts[0] ?? "Chất liệu bền đẹp, hoàn thiện tỉ mỉ";
  const f1 = product.facts[1] ?? "Thiết kế gọn nhẹ, tiện dùng mỗi ngày";
  const offer = product.offer ?? "Đặt hàng ngay hôm nay để nhận giá tốt";

  return [
    {
      id: "scr-opt-1",
      title: "Phương án 1 · Nêu vấn đề & Giải pháp",
      scenes: [
        {
          id: "sc-1-0",
          index: 0,
          narration: `Bạn đang tìm một mẫu ${product.name} vừa bền vừa tiện dụng mỗi ngày?`,
          onScreenText: product.name,
          assetId: "ast-01",
        },
        {
          id: "sc-1-1",
          index: 1,
          narration: f0,
          onScreenText: "Chất lượng vượt trội",
          assetId: "ast-02",
        },
        {
          id: "sc-1-2",
          index: 2,
          narration: f1,
          onScreenText: "Tiện lợi mọi lúc",
          assetId: "ast-03",
        },
        {
          id: "sc-1-3",
          index: 3,
          narration: `${offer}. Bấm giỏ hàng đặt ngay kẻo lỡ!`,
          onScreenText: offer,
          assetId: "ast-01",
        },
      ],
    },
    {
      id: "scr-opt-2",
      title: "Phương án 2 · Đánh giá trải nghiệm thực tế",
      scenes: [
        {
          id: "sc-2-0",
          index: 0,
          narration: `Mình vừa rinh em ${product.name} này về và phải chia sẻ ngay cho mọi người.`,
          onScreenText: "Review thực tế",
          assetId: "ast-01",
        },
        {
          id: "sc-2-1",
          index: 1,
          narration: `Điểm ưng nhất là ${f0.toLowerCase()}.`,
          onScreenText: f0.slice(0, 48),
          assetId: "ast-02",
        },
        {
          id: "sc-2-2",
          index: 2,
          narration: `Hiện đang có chương trình ${offer.toLowerCase()}.`,
          onScreenText: offer,
          assetId: "ast-03",
        },
      ],
    },
    {
      id: "scr-opt-3",
      title: "Phương án 3 · Chốt đơn ưu đãi nhanh",
      scenes: [
        {
          id: "sc-3-0",
          index: 0,
          narration: `Deal hời hôm nay dành riêng cho ${product.name}!`,
          onScreenText: "Ưu đãi hôm nay",
          assetId: "ast-01",
        },
        {
          id: "sc-3-1",
          index: 1,
          narration: `${f0}. ${f1}.`,
          onScreenText: "Bền đẹp – Tiện dụng",
          assetId: "ast-02",
        },
        {
          id: "sc-3-2",
          index: 2,
          narration: `${offer}. Số lượng có hạn, đặt ngay hôm nay!`,
          onScreenText: offer,
          assetId: "ast-03",
        },
      ],
    },
  ];
}

export const MOCK_PROJECTS: ProjectItem[] = [
  {
    id: "proj-01",
    workspaceId: MOCK_WORKSPACE_ID,
    productId: "prod-01",
    productName: "Bình giữ nhiệt inox 316 Hoa Mai 750ml",
    status: "awaiting_review",
    renderCount: 1,
    selectedScript: buildMockScripts(MOCK_PRODUCTS[0]!)[0],
    job: {
      id: "vid-job-01",
      state: "completed",
      progress: 100,
      videoUrl: "/sample-ad-9x16.mp4",
      durationSec: 22,
    },
    captionSuggestion: {
      title: "Bình giữ nhiệt inox 316 Hoa Mai 750ml – Giữ nóng 12h, lạnh 24h",
      description:
        "Bình giữ nhiệt ruột inox 316 an toàn sức khỏe, nắp chống tràn 360 độ tiện mang đi làm, đi học. Giảm 20% + Freeship hôm nay!",
      hashtags: ["#binhgiunhiet", "#inox316", "#giadungtienich", "#adstudiovn"],
    },
    aiLabeled: true,
    createdAt: "2026-12-26T10:00:00.000Z",
    updatedAt: "2026-12-26T10:04:00.000Z",
  },
  {
    id: "proj-02",
    workspaceId: MOCK_WORKSPACE_ID,
    productId: "prod-02",
    productName: "Túi tote vải canvas dày dặn chống thấm nhẹ",
    status: "approved",
    renderCount: 1,
    selectedScript: buildMockScripts(MOCK_PRODUCTS[1]!)[1],
    job: {
      id: "vid-job-02",
      state: "completed",
      progress: 100,
      videoUrl: "/sample-ad-9x16.mp4",
      durationSec: 18,
    },
    captionSuggestion: {
      title: "Túi tote canvas 16oz đứng phom – Đựng vừa laptop 15.6 inch",
      description:
        "Túi tote vải canvas dày dặn, có khóa kéo an toàn, đi học đi làm đều xinh. Mua 2 tặng 1 móc khóa thêu tên!",
      hashtags: ["#tuitote", "#tuicanvas", "#thoitrangnu", "#adstudiovn"],
    },
    aiLabeled: true,
    createdAt: "2026-12-24T15:20:00.000Z",
    updatedAt: "2026-12-24T15:30:00.000Z",
  },
  {
    id: "proj-03",
    workspaceId: MOCK_WORKSPACE_ID,
    productId: "prod-03",
    productName: "Trà hoa cúc đường phèn mật ong gói 15 viên",
    status: "rendering",
    renderCount: 1,
    selectedScript: buildMockScripts(MOCK_PRODUCTS[2]!)[0],
    job: {
      id: "vid-job-03",
      state: "active",
      progress: 65,
    },
    aiLabeled: true,
    createdAt: "2026-12-28T09:10:00.000Z",
    updatedAt: "2026-12-28T09:11:00.000Z",
  },
];
