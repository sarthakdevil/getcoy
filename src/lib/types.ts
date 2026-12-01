export type SwipeAction = "like" | "pass";

export interface PublicProfile {
  id: string;
  name: string;
  age: number;
  photo: string;
  bio: string;
  location: string;
  interests: string[];
  accentColor: string;
}

export interface SeedProfile extends PublicProfile {
  /**
   * Server-only flag indicating whether this user has already liked
   * the logged-in user. MUST NEVER be returned by GET /feed.
   */
  hasLikedUser: boolean;
}

export interface SwipeRecord {
  profileId: string;
  action: SwipeAction;
  swipedAt: string;
}

export interface MatchRecord {
  profile: PublicProfile;
  matchedAt: string;
}

export interface StoreState {
  swipes: Record<string, SwipeRecord>;
  matches: Record<string, string>;
}
