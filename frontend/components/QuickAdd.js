// "Quick add" sheet behind the + button: shortcuts that depend on the role.
import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useTheme } from '../theme/ThemeContext';
import { isPast } from '../utils/ui';
import { shortDate } from '../utils/stats';
import BottomSheet from './BottomSheet';
import ActionRow from './ActionRow';
import { FadeUp } from './kit';

export default function QuickAdd({ visible, onClose, navigation }) {
  const { user } = useAuth();
  const { registrations, myWorkshops, workshops, unread } = useData();
  const { colors } = useTheme();

  const go = (name, params) => {
    onClose();
    setTimeout(() => navigation.navigate(name, params), 180); // let the sheet slide away first
  };

  let rows;
  if (user?.role === 'organizer') {
    const upcoming = myWorkshops.filter((w) => !isPast(w.date));
    const next = upcoming[0];
    rows = [
      { icon: 'add-circle-outline', color: colors.turmeric, title: 'Naya workshop banao', subtitle: 'Title, skill, jagah aur date', onPress: () => go('CreateWorkshop') },
      next && { icon: 'checkmark-done-outline', color: colors.leaf, title: 'Attendance lagao', subtitle: `${next.title} · ${shortDate(next.date)}`, onPress: () => go('RegisteredUsers', { workshop: next }) },
      { icon: 'clipboard-outline', color: colors.sky, title: 'Mere workshops', subtitle: `${myWorkshops.length} workshops · ${upcoming.length} aane wale`, onPress: () => go('Workshops') },
      { icon: 'notifications-outline', color: colors.plum, title: 'Notifications', subtitle: unread ? `${unread} naye` : 'Sab padh liye', onPress: () => go('Notifications') },
    ];
  } else {
    const nextReg = registrations.filter((r) => !isPast(r.workshop.date)).sort((a, b) => new Date(a.workshop.date) - new Date(b.workshop.date))[0];
    rows = [
      nextReg && { icon: 'play', color: colors.terracotta, title: `Agla: ${nextReg.workshop.title}`, subtitle: `${shortDate(nextReg.workshop.date)} · ${nextReg.workshop.location}`, onPress: () => go('WorkshopDetails', { workshopId: nextReg.workshop._id, workshop: nextReg.workshop }) },
      { icon: 'search-outline', color: colors.sky, title: 'Workshops dhoondo', subtitle: `${workshops.length} workshops khule hain`, onPress: () => go('Workshops') },
      { icon: 'list-outline', color: colors.leaf, title: 'Meri registrations', subtitle: `${registrations.length} registrations`, onPress: () => go('MyRegistrations') },
      { icon: 'notifications-outline', color: colors.plum, title: 'Notifications', subtitle: unread ? `${unread} naye` : 'Sab padh liye', onPress: () => go('Notifications') },
    ];
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Quick add" subtitle="Seedha kaam pe jao.">
      {rows.filter(Boolean).map((r, i) => (
        <FadeUp key={r.title} delay={80 + i * 60}>
          <ActionRow icon={r.icon} iconColor={r.color} title={r.title} subtitle={r.subtitle} onPress={r.onPress} />
        </FadeUp>
      ))}
    </BottomSheet>
  );
}
