import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Video } from 'expo-av';
import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../constants/colors';

const { width } = Dimensions.get('window');

const HomeClient = ({ navigation }) => {
  const { user, profile, userRole } = useAuth();
  const videoRef = useRef(null);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);

  // Obtener nombre del usuario
  const getUserName = () => {
    if (profile?.full_name) return profile.full_name;
    if (user?.user_metadata?.first_name) return user.user_metadata.first_name;
    if (user?.email) return user.email.split('@')[0];
    return 'Cliente';
  };

  // Obtener inicial del avatar
  const getUserInitial = () => {
    const name = getUserName();
    return name.charAt(0).toUpperCase();
  };

  // Videos de ejemplo para el carrusel (solo estéticos)
  const videoCarousel = [
    {
      id: 1,
      title: '🔥 Entrenamiento de Fuerza',
      description: 'Rutina intensa para ganar músculo',
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      thumbnail: 'https://via.placeholder.com/400x200/0D1164/FFFFFF?text=Fuerza',
      duration: '3:45',
    },
    {
      id: 2,
      title: '🧘‍♀️ Yoga Matutino',
      description: 'Energía y flexibilidad para empezar el día',
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
      thumbnail: 'https://via.placeholder.com/400x200/FF2DF1/FFFFFF?text=Yoga',
      duration: '5:20',
    },
    {
      id: 3,
      title: '💪 Cardio HIIT',
      description: 'Quema calorías en 20 minutos',
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      thumbnail: 'https://via.placeholder.com/400x200/758694/FFFFFF?text=Cardio',
      duration: '4:15',
    },
    {
      id: 4,
      title: '🏋️‍♂️ Entrenamiento Funcional',
      description: 'Mejora tu resistencia y coordinación',
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFunflies.mp4',
      thumbnail: 'https://via.placeholder.com/400x200/0D1164/FFFFFF?text=Funcional',
      duration: '6:00',
    },
  ];

  // Estadísticas del usuario (datos estáticos de ejemplo)
  const userStats = {
    classesAttended: 12,
    totalPoints: 450,
    streakDays: 5,
    achievements: 3,
  };

  // Acciones rápidas
  const quickActions = [
    {
      id: 'reservas',
      title: 'Mis Reservas',
      icon: 'calendar',
      color: '#FF6B35',
      route: 'MyReservations',
    },
    {
      id: 'recompensas',
      title: 'Mis Recompensas',
      icon: 'gift',
      color: '#4CAF50',
      route: 'RewardsStore',
    },
    {
      id: 'progreso',
      title: 'Mi Progreso',
      icon: 'stats-chart',
      color: '#2196F3',
      route: 'MyProgress',
    },
    {
      id: 'asistencia',
      title: 'Mi Asistencia',
      icon: 'checkbox',
      color: '#9C27B0',
      route: 'AttendanceHistory',
    },
  ];

  const renderVideoItem = ({ item, index }) => (
    <View style={styles.videoCard}>
      <View style={styles.videoThumbnailContainer}>
        <Video
          source={{ uri: item.videoUrl }}
          rate={1.0}
          volume={1.0}
          isMuted={true}
          resizeMode="cover"
          shouldPlay={false}
          isLooping={false}
          useNativeControls={false}
          style={styles.videoThumbnail}
          videoStyle={styles.videoInner}
        />
        <View style={styles.videoOverlay}>
          <View style={styles.playIconContainer}>
            <Ionicons name="play-circle" size={50} color={colors.white} />
          </View>
          <View style={styles.videoDuration}>
            <Text style={styles.videoDurationText}>{item.duration}</Text>
          </View>
        </View>
      </View>
      <View style={styles.videoInfo}>
        <View>
          <Text style={styles.videoTitle}>{item.title}</Text>
          <Text style={styles.videoDescription}>{item.description}</Text>
        </View>
        <TouchableOpacity style={styles.watchButton}>
          <Text style={styles.watchButtonText}>Ver</Text>
          <Ionicons name="arrow-forward" size={14} color={colors.white} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      bounces={true}
    >
      {/* Header con gradiente y saludo */}
      <LinearGradient
        colors={[colors.primary, colors.secondary]}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>¡Hola, {getUserName()}! 👋</Text>
            <Text style={styles.subGreeting}>Bienvenido a Yeyos Fitness</Text>
          </View>
          <TouchableOpacity 
            style={styles.avatarButton}
            onPress={() => navigation.navigate('Profile')}
          >
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>{getUserInitial()}</Text>
            </View>
            <View style={styles.onlineDot} />
          </TouchableOpacity>
        </View>

        {/* Tarjeta de membresía */}
        <View style={styles.membershipCard}>
          <LinearGradient
            colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.1)']}
            style={styles.membershipGradient}
          >
            <View style={styles.membershipContent}>
              <View>
                <Text style={styles.membershipLabel}>Membresía</Text>
                <Text style={styles.membershipType}>
                  {profile?.membership_type === 'day' ? 'Día' :
                   profile?.membership_type === 'week' ? 'Semana' :
                   profile?.membership_type === 'month' ? 'Mes' : 'Activa'}
                </Text>
                <Text style={styles.membershipExpiry}>
                  {profile?.membership_expires_at 
                    ? `Vence: ${new Date(profile.membership_expires_at).toLocaleDateString()}` 
                    : 'Activa'}
                </Text>
              </View>
              <View style={styles.membershipIcon}>
                <Ionicons name="card" size={35} color={colors.white} />
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Estadísticas rápidas */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{userStats.classesAttended}</Text>
            <Text style={styles.statLabel}>Clases</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{userStats.totalPoints}</Text>
            <Text style={styles.statLabel}>Puntos</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{userStats.streakDays}</Text>
            <Text style={styles.statLabel}>Racha 🔥</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Contenido principal */}
      <View style={styles.content}>
        {/* Botones de acceso rápido */}
        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionTitle}>Acceso Rápido</Text>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action) => (
              <TouchableOpacity
                key={action.id}
                style={styles.quickActionCard}
                onPress={() => navigation.navigate(action.route)}
              >
                <LinearGradient
                  colors={[action.color, action.color + 'CC']}
                  style={styles.quickActionIcon}
                >
                  <Ionicons name={action.icon} size={24} color={colors.white} />
                </LinearGradient>
                <Text style={styles.quickActionTitle}>{action.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Carrusel de videos destacados */}
        <View style={styles.videosSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Videos Destacados</Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>Ver todos</Text>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={videoCarousel}
            renderItem={renderVideoItem}
            keyExtractor={(item) => item.id.toString()}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.videoCarousel}
            snapToInterval={width - 80}
            decelerationRate="fast"
          />
        </View>

        {/* Próximas clases (opcional) */}
        <View style={styles.upcomingSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Próximas Clases</Text>
            <TouchableOpacity onPress={() => navigation.navigate('ScheduleClient')}>
              <Text style={styles.seeAllText}>Ver horario</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.upcomingCard}>
            <LinearGradient
              colors={[colors.primary + '15', colors.secondary + '10']}
              style={styles.upcomingGradient}
            >
              <View style={styles.upcomingTime}>
                <Ionicons name="time" size={20} color={colors.primary} />
                <Text style={styles.upcomingTimeText}>Hoy, 6:00 PM</Text>
              </View>
              <Text style={styles.upcomingTitle}>Entrenamiento Funcional</Text>
              <Text style={styles.upcomingCoach}>Coach: Carlos Rodríguez</Text>
              <View style={styles.upcomingStatus}>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>Confirmada</Text>
                </View>
                <Text style={styles.upcomingSpots}>8/20 cupos</Text>
              </View>
            </LinearGradient>
          </View>
        </View>

        {/* Logros recientes */}
        <View style={styles.achievementsSection}>
          <Text style={styles.sectionTitle}>Logros Recientes</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.achievementCard}>
              <Ionicons name="flame" size={30} color={colors.warning} />
              <Text style={styles.achievementTitle}>5 días seguidos</Text>
              <Text style={styles.achievementDate}>Hace 2 días</Text>
            </View>
            <View style={styles.achievementCard}>
              <Ionicons name="fitness" size={30} color={colors.success} />
              <Text style={styles.achievementTitle}>10 clases</Text>
              <Text style={styles.achievementDate}>Hace 5 días</Text>
            </View>
            <View style={styles.achievementCard}>
              <Ionicons name="gift" size={30} color={colors.secondary} />
              <Text style={styles.achievementTitle}>Primera recompensa</Text>
              <Text style={styles.achievementDate}>Hace 1 semana</Text>
            </View>
          </ScrollView>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Sigue entrenando, sigue creciendo 💪</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: 20,
    paddingTop: 50,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.white,
  },
  subGreeting: {
    fontSize: 14,
    color: colors.white,
    opacity: 0.9,
    marginTop: 4,
  },
  avatarButton: {
    position: 'relative',
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
  },
  membershipCard: {
    marginBottom: 20,
    borderRadius: 15,
    overflow: 'hidden',
  },
  membershipGradient: {
    padding: 15,
    borderRadius: 15,
  },
  membershipContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  membershipLabel: {
    fontSize: 12,
    color: colors.white,
    opacity: 0.8,
  },
  membershipType: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.white,
    marginTop: 4,
  },
  membershipExpiry: {
    fontSize: 11,
    color: colors.white,
    opacity: 0.7,
    marginTop: 4,
  },
  membershipIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    padding: 15,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.white,
  },
  statLabel: {
    fontSize: 12,
    color: colors.white,
    opacity: 0.8,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  content: {
    padding: 20,
  },
  quickActionsSection: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primaryDark,
    marginBottom: 15,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionCard: {
    width: '23%',
    alignItems: 'center',
    marginBottom: 10,
  },
  quickActionIcon: {
    width: 55,
    height: 55,
    borderRadius: 27.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  quickActionTitle: {
    fontSize: 11,
    color: colors.darkGray,
    textAlign: 'center',
  },
  videosSection: {
    marginBottom: 25,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  seeAllText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '500',
  },
  videoCarousel: {
    paddingRight: 20,
  },
  videoCard: {
    width: width - 80,
    marginRight: 15,
    backgroundColor: colors.white,
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  videoThumbnailContainer: {
    position: 'relative',
    height: 150,
  },
  videoThumbnail: {
    width: '100%',
    height: 150,
  },
  videoInner: {
    width: '100%',
    height: '100%',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoDuration: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
  },
  videoDurationText: {
    color: colors.white,
    fontSize: 11,
  },
  videoInfo: {
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  videoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.dark,
  },
  videoDescription: {
    fontSize: 11,
    color: colors.darkGray,
    marginTop: 2,
  },
  watchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    gap: 5,
  },
  watchButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '500',
  },
  upcomingSection: {
    marginBottom: 25,
  },
  upcomingCard: {
    borderRadius: 15,
    overflow: 'hidden',
  },
  upcomingGradient: {
    padding: 15,
  },
  upcomingTime: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  upcomingTimeText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '500',
    marginLeft: 6,
  },
  upcomingTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.dark,
    marginBottom: 4,
  },
  upcomingCoach: {
    fontSize: 13,
    color: colors.darkGray,
    marginBottom: 10,
  },
  upcomingStatus: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    backgroundColor: colors.success + '20',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '500',
  },
  upcomingSpots: {
    fontSize: 12,
    color: colors.darkGray,
  },
  achievementsSection: {
    marginBottom: 25,
  },
  achievementCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 15,
    marginRight: 12,
    alignItems: 'center',
    minWidth: 100,
    elevation: 2,
  },
  achievementTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.dark,
    marginTop: 8,
    textAlign: 'center',
  },
  achievementDate: {
    fontSize: 10,
    color: colors.darkGray,
    marginTop: 4,
  },
  footer: {
    padding: 20,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.lightGray,
  },
  footerText: {
    fontSize: 12,
    color: colors.darkGray,
    fontStyle: 'italic',
  },
});

export default HomeClient;