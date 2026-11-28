
import React, { useState, useEffect, createContext, useContext } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, StatusBar, Linking
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const AppContext = createContext(null);

const COLORS = {
  bg: '#0B1118',
  card: '#141E29',
  card2: '#1A2734',
  border: '#263645',
  text: '#F3F7FA',
  muted: '#91A4B5',
  accent: '#67E8C2',
  accentDark: '#193E39',
  blue: '#8BB8FF',
  orange: '#FFB86B',
  danger: '#FF7B86'
};

const STORAGE_KEY = '@nomad_visits';

function formatDate(date) {
  return new Date(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

function formatShortDate(date) {
  return new Date(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short'
  });
}

function distanceBetween(a, b) {
  const rad = value => value * Math.PI / 180;
  const R = 6371;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const lat1 = rad(a.latitude);
  const lat2 = rad(b.latitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) *
    Math.sin(dLon / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(h));
}

async function getCurrentPlace() {
  const permission = await Location.requestForegroundPermissionsAsync();

  if (permission.status !== 'granted') {
    throw new Error('permission');
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced
  });

  const latitude = position.coords.latitude;
  const longitude = position.coords.longitude;

  let city = 'Localização identificada';

  try {
    const addresses = await Location.reverseGeocodeAsync({
      latitude,
      longitude
    });

    if (addresses.length > 0) {
      const address = addresses[0];
      city =
        address.city ||
        address.subregion ||
        address.region ||
        'Localização identificada';
    }
  } catch (error) {
    // As coordenadas continuam disponíveis mesmo sem endereço.
  }

  return {
    latitude,
    longitude,
    city
  };
}

function useApp() {
  return useContext(AppContext);
}

function Screen({ children }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.screen}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

function Header({ eyebrow, title, subtitle, right }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        <Text style={styles.pageTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function PrimaryButton({ title, icon, onPress, loading, style }) {
  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      disabled={loading}
      style={[styles.primaryButton, style]}
    >
      {loading ? (
        <ActivityIndicator color={COLORS.bg} />
      ) : (
        <>
          {!!icon && <Ionicons name={icon} size={19} color={COLORS.bg} />}
          <Text style={styles.primaryButtonText}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

function SecondaryButton({ title, icon, onPress, style }) {
  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      style={[styles.secondaryButton, style]}
    >
      {!!icon && <Ionicons name={icon} size={18} color={COLORS.accent} />}
      <Text style={styles.secondaryButtonText}>{title}</Text>
    </TouchableOpacity>
  );
}

function SectionTitle({ title, action, onPress }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {!!action && (
        <TouchableOpacity onPress={onPress}>
          <Text style={styles.actionText}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function VisitCard({ visit, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.82} onPress={onPress}>
      <Card style={styles.visitCard}>
        <View style={styles.visitIcon}>
          <Ionicons name="location" size={21} color={COLORS.accent} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.visitTitle} numberOfLines={1}>
            {visit.title}
          </Text>
          <Text style={styles.visitCity} numberOfLines={1}>
            {visit.city}
          </Text>
          <Text style={styles.visitDate}>
            {formatShortDate(visit.createdAt)}
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
      </Card>
    </TouchableOpacity>
  );
}

function EmptyState({ icon, title, description }) {
  return (
    <Card style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={COLORS.accent} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
    </Card>
  );
}

// ---------------- HOME ----------------

function HomeScreen({ navigation }) {
  const { visits } = useApp();

  const latest = visits[0];

  return (
    <Screen>
      <Header
        eyebrow="NOMAD / YOUR JOURNEY"
        title="Descubra o seu mundo."
        subtitle="Cada lugar guarda uma história."
        right={
          <View style={styles.avatar}>
            <Ionicons name="compass" size={22} color={COLORS.accent} />
          </View>
        }
      />

      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>SEU DIÁRIO PESSOAL</Text>
          </View>
          <Ionicons name="earth-outline" size={27} color={COLORS.accent} />
        </View>

        <Text style={styles.heroTitle}>
          O mundo é{'\n'}feito de momentos.
        </Text>

        <Text style={styles.heroDescription}>
          Registre os lugares que fazem parte da sua história.
        </Text>

        <PrimaryButton
          title="Registrar uma visita"
          icon="add"
          onPress={() => navigation.navigate('NewCheckin')}
          style={{ marginTop: 22 }}
        />

        <View style={styles.heroDecoration}>
          <View style={styles.heroCircle1} />
          <View style={styles.heroCircle2} />
        </View>
      </View>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <Text style={styles.statNumber}>{visits.length}</Text>
          <Text style={styles.statLabel}>LUGARES</Text>
        </Card>

        <Card style={styles.statCard}>
          <Text style={styles.statNumber}>
            {new Set(visits.map(v => v.city)).size}
          </Text>
          <Text style={styles.statLabel}>LOCALIDADES</Text>
        </Card>
      </View>

      <SectionTitle
        title="Memórias recentes"
        action="Ver todas"
        onPress={() => navigation.navigate('Checkins')}
      />

      {latest ? (
        <VisitCard
          visit={latest}
          onPress={() =>
            navigation.navigate('CheckinDetail', { visitId: latest.id })
          }
        />
      ) : (
        <EmptyState
          icon="journal-outline"
          title="Sua jornada começa aqui"
          description="Faça seu primeiro registro e comece a construir seu diário de descobertas."
        />
      )}

      <SectionTitle title="Explore o NOMAD" />

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('Explore')}
      >
        <Card style={styles.exploreBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.exploreTitle}>Sua localização</Text>
            <Text style={styles.exploreText}>
              Descubra onde você está e transforme coordenadas em lembranças.
            </Text>
          </View>
          <View style={styles.exploreIcon}>
            <Ionicons name="navigate" size={25} color={COLORS.accent} />
          </View>
        </Card>
      </TouchableOpacity>
    </Screen>
  );
}

// ---------------- HISTORY ----------------

function CheckinsScreen({ navigation }) {
  const { visits } = useApp();
  const [search, setSearch] = useState('');

  const filtered = visits.filter(item =>
    `${item.title} ${item.city}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Screen>
      <Header
        eyebrow="YOUR COLLECTION"
        title="Memórias"
        subtitle={`${visits.length} registros na sua jornada`}
      />

      <View style={styles.searchBox}>
        <Ionicons name="search" size={20} color={COLORS.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar lugar ou cidade..."
          placeholderTextColor={COLORS.muted}
          style={styles.searchInput}
        />
      </View>

      <PrimaryButton
        title="Novo registro"
        icon="add"
        onPress={() => navigation.navigate('NewCheckin')}
        style={{ marginBottom: 22 }}
      />

      <SectionTitle title="Todos os registros" />

      {filtered.length > 0 ? (
        filtered.map(visit => (
          <VisitCard
            key={visit.id}
            visit={visit}
            onPress={() =>
              navigation.navigate('CheckinDetail', { visitId: visit.id })
            }
          />
        ))
      ) : (
        <EmptyState
          icon="map-outline"
          title="Nenhuma memória encontrada"
          description="Seus registros aparecerão aqui. Experimente buscar por outro nome."
        />
      )}
    </Screen>
  );
}

// ---------------- NEW CHECK-IN ----------------

function NewCheckinScreen({ navigation }) {
  const { addVisit } = useApp();

  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [place, setPlace] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [saving, setSaving] = useState(false);

  async function locate() {
    setLoadingLocation(true);

    try {
      const result = await getCurrentPlace();
      setPlace(result);
    } catch (error) {
      if (error.message === 'permission') {
        Alert.alert(
          'Permissão necessária',
          'Para registrar um lugar com precisão, permita o acesso à localização enquanto utiliza o aplicativo.'
        );
      } else {
        Alert.alert(
          'Não foi possível obter a localização',
          'Verifique se o GPS está ativado e tente novamente.'
        );
      }
    } finally {
      setLoadingLocation(false);
    }
  }

  async function save() {
    if (!title.trim()) {
      Alert.alert('Nome do lugar', 'Digite um nome para este registro.');
      return;
    }

    if (!place) {
      Alert.alert(
        'Localização necessária',
        'Obtenha a localização atual antes de salvar sua visita.'
      );
      return;
    }

    setSaving(true);

    try {
      await addVisit({
        id: Date.now().toString(),
        title: title.trim(),
        note: note.trim(),
        city: place.city,
        latitude: place.latitude,
        longitude: place.longitude,
        createdAt: new Date().toISOString()
      });

      Alert.alert('Memória registrada', 'Sua visita foi salva com sucesso.', [
        {
          text: 'Continuar',
          onPress: () => navigation.goBack()
        }
      ]);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar o registro.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Header
        eyebrow="NEW MEMORY"
        title="Registrar visita"
        subtitle="Guarde este momento no seu diário."
      />

      <Card>
        <Text style={styles.inputLabel}>Nome do lugar</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Ex.: Café favorito"
          placeholderTextColor={COLORS.muted}
          style={styles.input}
          maxLength={70}
        />

        <Text style={styles.inputLabel}>Sua lembrança</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="O que torna este lugar especial?"
          placeholderTextColor={COLORS.muted}
          style={[styles.input, styles.textArea]}
          multiline
          textAlignVertical="top"
          maxLength={500}
        />

        <Text style={styles.inputLabel}>Localização</Text>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={locate}
          style={styles.locationButton}
        >
          <View style={styles.locationButtonIcon}>
            <Ionicons name="navigate" size={22} color={COLORS.accent} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.locationButtonTitle}>
              {place ? place.city : 'Obter localização atual'}
            </Text>
            <Text style={styles.locationButtonSubtitle}>
              {place
                ? `${place.latitude.toFixed(5)}, ${place.longitude.toFixed(5)}`
                : 'Usar GPS do dispositivo'}
            </Text>
          </View>

          {loadingLocation ? (
            <ActivityIndicator color={COLORS.accent} />
          ) : (
            <Ionicons
              name={place ? 'checkmark-circle' : 'chevron-forward'}
              size={22}
              color={place ? COLORS.accent : COLORS.muted}
            />
          )}
        </TouchableOpacity>

        <Text style={styles.helperText}>
          A localização será utilizada somente para este registro.
        </Text>
      </Card>

      <PrimaryButton
        title="Salvar memória"
        icon="bookmark"
        onPress={save}
        loading={saving}
        style={{ marginTop: 20 }}
      />

      <SecondaryButton
        title="Cancelar"
        icon="close"
        onPress={() => navigation.goBack()}
        style={{ marginTop: 10 }}
      />
    </Screen>
  );
}

// ---------------- EXPLORE ----------------

function ExploreScreen() {
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(false);

  async function locate() {
    setLoading(true);

    try {
      const result = await getCurrentPlace();
      setPlace(result);
    } catch (error) {
      if (error.message === 'permission') {
        Alert.alert(
          'Acesso à localização',
          'A permissão foi negada. Você pode continuar usando as outras funções do NOMAD.'
        );
      } else {
        Alert.alert(
          'Localização indisponível',
          'Ative o GPS do aparelho e tente novamente.'
        );
      }
    } finally {
      setLoading(false);
    }
  }

  function openMap() {
    if (!place) return;

    const url = `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`;

    Linking.openURL(url).catch(() => {
      Alert.alert('Erro', 'Não foi possível abrir o mapa.');
    });
  }

  return (
    <Screen>
      <Header
        eyebrow="DISCOVER"
        title="Explore"
        subtitle="O próximo destino pode estar mais perto do que você imagina."
      />

      <Card style={styles.locationHero}>
        <View style={styles.locationHeroIcon}>
          <Ionicons name="compass" size={32} color={COLORS.accent} />
        </View>

        <Text style={styles.locationHeroTitle}>
          Onde você está agora?
        </Text>

        <Text style={styles.locationHeroText}>
          Consulte sua posição atual e visualize o local no mapa.
        </Text>

        <PrimaryButton
          title={place ? 'Atualizar localização' : 'Encontrar minha localização'}
          icon="locate"
          onPress={locate}
          loading={loading}
          style={{ marginTop: 20 }}
        />
      </Card>

      {place && (
        <Card style={{ marginTop: 18 }}>
          <Text style={styles.inputLabel}>LOCAL IDENTIFICADO</Text>
          <Text style={styles.locationResultTitle}>{place.city}</Text>

          <View style={styles.coordinateRow}>
            <Text style={styles.coordinateLabel}>Latitude</Text>
            <Text style={styles.coordinateValue}>
              {place.latitude.toFixed(6)}
            </Text>
          </View>

          <View style={styles.coordinateRow}>
            <Text style={styles.coordinateLabel}>Longitude</Text>
            <Text style={styles.coordinateValue}>
              {place.longitude.toFixed(6)}
            </Text>
          </View>

          <SecondaryButton
            title="Abrir no Google Maps"
            icon="map"
            onPress={openMap}
            style={{ marginTop: 18 }}
          />
        </Card>
      )}

      <View style={{ marginTop: 24 }}>
        <SectionTitle title="Uma nova perspectiva" />

        <Card>
          <Text style={styles.tipTitle}>Observe o que está ao seu redor.</Text>
          <Text style={styles.tipText}>
            Às vezes, uma experiência memorável não exige uma viagem longa.
            Um café, uma praça ou uma rua diferente podem se tornar parte
            da sua história.
          </Text>
        </Card>
      </View>
    </Screen>
  );
}

// ---------------- INSIGHTS ----------------

function InsightsScreen() {
  const { visits } = useApp();

  const cities = new Set(visits.map(v => v.city)).size;

  let totalDistance = 0;

  for (let i = 1; i < visits.length; i++) {
    totalDistance += distanceBetween(
      visits[i - 1],
      visits[i]
    );
  }

  return (
    <Screen>
      <Header
        eyebrow="YOUR JOURNEY"
        title="Insights"
        subtitle="Uma visão geral das suas descobertas."
      />

      <Card style={styles.insightsHero}>
        <Text style={styles.insightsEyebrow}>SUA COLEÇÃO</Text>
        <Text style={styles.insightsNumber}>{visits.length}</Text>
        <Text style={styles.insightsCaption}>lugares registrados</Text>
        <View style={styles.insightsLine} />
        <Text style={styles.insightsSmall}>
          Cada registro é uma lembrança que merece ser guardada.
        </Text>
      </Card>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <Ionicons name="location-outline" size={22} color={COLORS.accent} />
          <Text style={styles.statNumber}>{cities}</Text>
          <Text style={styles.statLabel}>LOCALIDADES</Text>
        </Card>

        <Card style={styles.statCard}>
          <Ionicons name="navigate-outline" size={22} color={COLORS.blue} />
          <Text style={styles.statNumber}>
            {totalDistance < 1
              ? `${Math.round(totalDistance * 1000)} m`
              : `${totalDistance.toFixed(1)} km`}
          </Text>
          <Text style={styles.statLabel}>ENTRE REGISTROS</Text>
        </Card>
      </View>

      <Card style={{ marginTop: 20 }}>
        <Text style={styles.sectionTitle}>Como interpretar</Text>
        <Text style={styles.tipText}>
          A distância é uma estimativa em linha reta entre os registros,
          considerando a ordem em que foram salvos. Ela não representa
          necessariamente a distância real percorrida pelas ruas.
        </Text>
      </Card>

      {visits.length === 0 && (
        <EmptyState
          icon="analytics-outline"
          title="Seus insights aparecerão aqui"
          description="Registre sua primeira visita para começar a acompanhar sua jornada."
        />
      )}
    </Screen>
  );
}

// ---------------- PROFILE ----------------

function ProfileScreen() {
  const { visits } = useApp();

  return (
    <Screen>
      <Header
        eyebrow="PERSONAL SPACE"
        title="Perfil"
        subtitle="Seu espaço dentro do NOMAD."
      />

      <Card style={styles.profileCard}>
        <View style={styles.profileAvatar}>
          <Ionicons name="person" size={34} color={COLORS.accent} />
        </View>

        <Text style={styles.profileName}>Explorador NOMAD</Text>
        <Text style={styles.profileSubtitle}>Diário pessoal de descobertas</Text>

        <View style={styles.profileDivider} />

        <View style={styles.profileStats}>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.profileStatNumber}>{visits.length}</Text>
            <Text style={styles.statLabel}>REGISTROS</Text>
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.profileStatNumber}>
              {new Set(visits.map(v => v.city)).size}
            </Text>
            <Text style={styles.statLabel}>LUGARES</Text>
          </View>
        </View>
      </Card>

      <SectionTitle title="Sobre o aplicativo" />

      <Card>
        <View style={styles.aboutRow}>
          <Ionicons name="compass-outline" size={22} color={COLORS.accent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.aboutTitle}>NOMAD</Text>
            <Text style={styles.aboutText}>Diário de descobertas</Text>
          </View>
          <Text style={styles.version}>v1.0</Text>
        </View>

        <Text style={styles.tipText}>
          Um aplicativo desenvolvido em React Native com Expo, que utiliza
          geolocalização para registrar lugares e guardar memórias pessoais.
        </Text>
      </Card>

      <Card style={{ marginTop: 14 }}>
        <Text style={styles.inputLabel}>TECNOLOGIAS</Text>
        <Text style={styles.techText}>React Native · Expo · React Navigation</Text>
        <Text style={styles.techText}>Expo Location · AsyncStorage</Text>
      </Card>
    </Screen>
  );
}

// ---------------- VISIT DETAILS ----------------

function CheckinDetailScreen({ route, navigation }) {
  const { visits, removeVisit } = useApp();

  const visit = visits.find(v => v.id === route.params.visitId);

  if (!visit) {
    return (
      <Screen>
        <Header title="Registro não encontrado" />
        <SecondaryButton
          title="Voltar"
          icon="arrow-back"
          onPress={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  function deleteVisit() {
    Alert.alert(
      'Excluir memória?',
      'Este registro será removido permanentemente do seu diário.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await removeVisit(visit.id);
            navigation.goBack();
          }
        }
      ]
    );
  }

  function openMap() {
    const url = `https://www.google.com/maps/search/?api=1&query=${visit.latitude},${visit.longitude}`;
    Linking.openURL(url).catch(() =>
      Alert.alert('Erro', 'Não foi possível abrir o mapa.')
    );
  }

  return (
    <Screen>
      <Header
        eyebrow="YOUR MEMORY"
        title={visit.title}
        subtitle={formatDate(visit.createdAt)}
      />

      <Card>
        <View style={styles.detailIcon}>
          <Ionicons name="location" size={30} color={COLORS.accent} />
        </View>

        <Text style={styles.detailCity}>{visit.city}</Text>

        {!!visit.note && (
          <Text style={styles.detailNote}>{visit.note}</Text>
        )}

        <View style={styles.profileDivider} />

        <Text style={styles.inputLabel}>COORDENADAS</Text>

        <View style={styles.coordinateRow}>
          <Text style={styles.coordinateLabel}>Latitude</Text>
          <Text style={styles.coordinateValue}>
            {visit.latitude.toFixed(6)}
          </Text>
        </View>

        <View style={styles.coordinateRow}>
          <Text style={styles.coordinateLabel}>Longitude</Text>
          <Text style={styles.coordinateValue}>
            {visit.longitude.toFixed(6)}
          </Text>
        </View>

        <SecondaryButton
          title="Ver no Google Maps"
          icon="map-outline"
          onPress={openMap}
          style={{ marginTop: 20 }}
        />
      </Card>

      <TouchableOpacity
        onPress={deleteVisit}
        style={styles.deleteButton}
      >
        <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
        <Text style={styles.deleteText}>Excluir registro</Text>
      </TouchableOpacity>
    </Screen>
  );
}

// ---------------- NAVIGATION ----------------

function MainTabs() {
  const icons = {
    Home: 'home-outline',
    Checkins: 'book-outline',
    Explore: 'compass-outline',
    Insights: 'stats-chart-outline',
    Profile: 'person-outline'
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: {
          backgroundColor: COLORS.bg,
          borderTopColor: COLORS.border,
          height: 66,
          paddingTop: 8,
          paddingBottom: 8
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600'
        },
        tabBarIcon: ({ color, size }) => (
          <Ionicons
            name={icons[route.name]}
            size={size}
            color={color}
          />
        )
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarLabel: 'Início' }}
      />
      <Tab.Screen
        name="Checkins"
        component={CheckinsScreen}
        options={{ tabBarLabel: 'Memórias' }}
      />
      <Tab.Screen
        name="Explore"
        component={ExploreScreen}
        options={{ tabBarLabel: 'Explorar' }}
      />
      <Tab.Screen
        name="Insights"
        component={InsightsScreen}
        options={{ tabBarLabel: 'Insights' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarLabel: 'Perfil' }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const [visits, setVisits] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);

        if (saved) {
          setVisits(JSON.parse(saved));
        }
      } catch (error) {
        console.log('Erro ao carregar registros:', error);
      } finally {
        setLoaded(true);
      }
    }

    loadData();
  }, []);

  useEffect(() => {
    if (loaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(visits))
        .catch(error => console.log('Erro ao salvar:', error));
    }
  }, [visits, loaded]);

  async function addVisit(visit) {
    setVisits(current => [visit, ...current]);
  }

  async function removeVisit(id) {
    setVisits(current => current.filter(item => item.id !== id));
  }

  if (!loaded) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Preparando sua jornada...</Text>
      </View>
    );
  }

  return (
    <AppContext.Provider value={{ visits, addVisit, removeVisit }}>
      <NavigationContainer>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: COLORS.bg },
            animation: 'slide_from_right'
          }}
        >
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="NewCheckin" component={NewCheckinScreen} />
          <Stack.Screen name="CheckinDetail" component={CheckinDetailScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </AppContext.Provider>
  );
}

// ---------------- DESIGN SYSTEM ----------------

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg
  },
  screen: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 32
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 14,
    fontSize: 14
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24
  },
  eyebrow: {
    color: COLORS.accent,
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: '700',
    marginBottom: 9
  },
  pageTitle: {
    color: COLORS.text,
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -0.7
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: COLORS.card2,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12
  },
  hero: {
    backgroundColor: '#17352F',
    borderRadius: 27,
    padding: 23,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#28594D'
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#21483E',
    borderRadius: 30,
    paddingVertical: 7,
    paddingHorizontal: 10
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
    marginRight: 7
  },
  liveText: {
    color: COLORS.accent,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1
  },
  heroTitle: {
    color: COLORS.text,
    fontSize: 32,
    fontWeight: '800',
    lineHeight: 38,
    letterSpacing: -1,
    marginTop: 25
  },
  heroDescription: {
    color: '#B7D5CC',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
    maxWidth: 230
  },
  heroDecoration: {
    position: 'absolute',
    right: -45,
    bottom: -70
  },
  heroCircle1: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1,
    borderColor: '#37685B'
  },
  heroCircle2: {
    position: 'absolute',
    top: 25,
    left: 25,
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 1,
    borderColor: '#37685B'
  },
  primaryButton: {
    backgroundColor: COLORS.accent,
    minHeight: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 18
  },
  primaryButtonText: {
    color: COLORS.bg,
    fontSize: 14,
    fontWeight: '800'
  },
  secondaryButton: {
    backgroundColor: COLORS.card2,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 50,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 16
  },
  secondaryButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700'
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 26
  },
  statCard: {
    flex: 1,
    padding: 17,
    minHeight: 100
  },
  statNumber: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 6
  },
  statLabel: {
    color: COLORS.muted,
    fontSize: 9,
    letterSpacing: 1.2,
    fontWeight: '700',
    marginTop: 6
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
    marginTop: 4
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800'
  },
  actionText: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: '700'
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18
  },
  visitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 10,
    padding: 15
  },
  visitIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: COLORS.accentDark,
    justifyContent: 'center',
    alignItems: 'center'
  },
  visitTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700'
  },
  visitCity: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4
  },
  visitDate: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
    marginBottom: 20
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: COLORS.accentDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center'
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 260
  },
  exploreBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginBottom: 10
  },
  exploreTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800'
  },
  exploreText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7
  },
  exploreIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: COLORS.accentDark,
    justifyContent: 'center',
    alignItems: 'center'
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 16,
    height: 52
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13
  },
  inputLabel: {
    color: COLORS.muted,
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '800',
    marginBottom: 10,
    marginTop: 5
  },
  input: {
    backgroundColor: COLORS.card2,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    color: COLORS.text,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
    marginBottom: 18
  },
  textArea: {
    minHeight: 115,
    textAlignVertical: 'top'
  },
  locationButton: {
    backgroundColor: COLORS.card2,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  locationButtonIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.accentDark,
    alignItems: 'center',
    justifyContent: 'center'
  },
  locationButtonTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700'
  },
  locationButtonSubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5
  },
  helperText: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 12
  },
  locationHero: {
    alignItems: 'center',
    padding: 25
  },
  locationHeroIcon: {
    width: 70,
    height: 70,
    borderRadius: 24,
    backgroundColor: COLORS.accentDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20
  },
  locationHeroTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center'
  },
  locationHeroText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 9
  },
  locationResultTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '800',
    marginBottom: 18
  },
  coordinateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border
  },
  coordinateLabel: {
    color: COLORS.muted,
    fontSize: 12
  },
  coordinateValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700'
  },
  tipTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 9
  },
  tipText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 20
  },
  insightsHero: {
    backgroundColor: '#17352F',
    borderColor: '#28594D',
    padding: 25,
    marginBottom: 16
  },
  insightsEyebrow: {
    color: COLORS.accent,
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: '800'
  },
  insightsNumber: {
    color: COLORS.text,
    fontSize: 58,
    fontWeight: '800',
    marginTop: 12
  },
  insightsCaption: {
    color: '#B7D5CC',
    fontSize: 13
  },
  insightsLine: {
    height: 1,
    backgroundColor: '#37685B',
    marginVertical: 20
  },
  insightsSmall: {
    color: '#B7D5CC',
    fontSize: 12,
    lineHeight: 19
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: 27,
    marginBottom: 25
  },
  profileAvatar: {
    width: 75,
    height: 75,
    borderRadius: 26,
    backgroundColor: COLORS.accentDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15
  },
  profileName: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800'
  },
  profileSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 7
  },
  profileDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    width: '100%',
    marginVertical: 22
  },
  profileStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%'
  },
  profileStatNumber: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800'
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 17
  },
  aboutTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800'
  },
  aboutText: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4
  },
  version: {
    color: COLORS.muted,
    fontSize: 11
  },
  techText: {
    color: COLORS.text,
    fontSize: 12,
    marginBottom: 8
  },
  detailIcon: {
    width: 62,
    height: 62,
    borderRadius: 21,
    backgroundColor: COLORS.accentDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 17
  },
  detailCity: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800'
  },
  detailNote: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 13
  },
  deleteButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: 17,
    marginTop: 12
  },
  deleteText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '700'
  }
});

