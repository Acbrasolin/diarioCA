import { NavigatorScreenParams } from '@react-navigation/native';
import { EventFilterKind } from '../types';

export type AuthStackParamList = {
  Login: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Feed: { initialFilter?: EventFilterKind } | undefined;
  Calendar: undefined;
  Reservations: undefined;
  Profile: undefined;
};

export type AppStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  EventDetail: { eventId: number };
  NewReservation: undefined;
  MyEvents: undefined;
  Notifications: undefined;
  Support: undefined;
};
