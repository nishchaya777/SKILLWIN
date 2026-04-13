// Client → Server events
export enum ClientEvent {
  QUEUE_JOIN = 'queue:join',
  QUEUE_LEAVE = 'queue:leave',
  GAME_MOVE = 'game:move',
  GAME_RESIGN = 'game:resign',
  GAME_DRAW_OFFER = 'game:draw_offer',
  GAME_DRAW_ACCEPT = 'game:draw_accept',
  GAME_DRAW_DECLINE = 'game:draw_decline',
  GAME_RECONNECT = 'game:reconnect',
  TOURNAMENT_JOIN_ROOM = 'tournament:join_room',
}

// Server → Client events
export enum ServerEvent {
  QUEUE_MATCHED = 'queue:matched',
  QUEUE_STATUS = 'queue:status',
  GAME_START = 'game:start',
  GAME_STATE = 'game:state',
  GAME_MOVE = 'game:move',
  GAME_END = 'game:end',
  GAME_DRAW_OFFERED = 'game:draw_offered',
  GAME_DRAW_DECLINED = 'game:draw_declined',
  GAME_OPPONENT_DISCONNECTED = 'game:opponent_disconnected',
  GAME_OPPONENT_RECONNECTED = 'game:opponent_reconnected',
  GAME_TIMER_WARNING = 'game:timer_warning',
  GAME_INVALID_MOVE = 'game:invalid_move',
  TOURNAMENT_UPDATE = 'tournament:update',
  TOURNAMENT_ROUND_START = 'tournament:round_start',
  TOURNAMENT_ELIMINATED = 'tournament:eliminated',
  LEADERBOARD_UPDATE = 'leaderboard:update',
  NOTIFICATION = 'notification',
  ERROR = 'error',
}
