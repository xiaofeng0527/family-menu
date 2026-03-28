// Room Types
export type RoomStatus = 'OPEN' | 'LOCKED' | 'CONFIRMED';

export interface Room {
  id: string;
  name: string;
  code: string;
  displayCode: string;
  deadline: string | null;
  status: RoomStatus;
  creatorId: string;
  isAdmin: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoomInput {
  name: string;
  creatorId: string;
}

export interface UpdateRoomInput {
  name?: string;
  deadline?: string | null;
  status?: RoomStatus;
  isAdmin?: string;
}

// Dish Types
export type DishCategory = 'COLD' | 'HOT' | 'SOUP' | 'STAPLE' | 'DRINK' | 'OTHER';

export interface Dish {
  id: string;
  name: string;
  imageUrl: string | null;
  localPath: string | null;
  category: DishCategory;
  tags: string;
  price: number | null;
  isPublic: boolean;
  validFrom: string | null;
  validTo: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDishInput {
  name: string;
  imageUrl?: string;
  localPath?: string;
  category: DishCategory;
  tags?: string;
  price?: number;
  isPublic?: boolean;
  validFrom?: string;
  validTo?: string;
  sortOrder?: number;
}

export interface UpdateDishInput {
  name?: string;
  imageUrl?: string;
  localPath?: string;
  category?: DishCategory;
  tags?: string;
  price?: number;
  isPublic?: boolean;
  validFrom?: string;
  validTo?: string;
  sortOrder?: number;
}

// Session Types
export interface UserSession {
  id: string;
  userId: string;
  nickName: string;
  createdAt: string;
  lastSeenAt: string;
}

// Order Types
export interface Order {
  id: string;
  userName: string;
  roomId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  dishId: string;
  dish?: Dish;
}

// API Response Types
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  message: string;
}
