import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  SafeAreaView,
} from 'react-native';

// TypeScript-tyypit API-vastauksille
interface GeoResult {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface WeatherData {
  city: string;
  country: string;
  temperature: number;
  windspeed: number;
  weathercode: number;
}

// Apufunktio Open-Meteon sääkoodien muuntamiseksi tekstiksi
const getWeatherDescription = (code: number): string => {
  if (code === 0) return '☀️ Selkeää';
  if (code >= 1 && code <= 3) return '⛅ Puolipilvistä / Pilvistä';
  if (code === 45 || code === 48) return '🌫️ Sumua';
  if (code >= 51 && code <= 67) return '🌧️ Sadetta';
  if (code >= 71 && code <= 77) return '❄️ Lumisadetta';
  if (code >= 80 && code <= 82) return '🌦️ Sadekuuroja';
  if (code >= 85 && code <= 86) return '🌨️ Lumikuuroja';
  if (code >= 95) return '⛈️ Ukkosta';
  return '🌡️ Vaihtelevaa säätä';
};

export default function App() {
  const [cityInput, setCityInput] = useState<string>('Oulu');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = async () => {
    const trimmedCity = cityInput.trim();
    if (!trimmedCity) {
      setError('Syötä kaupungin nimi.');
      return;
    }

    Keyboard.dismiss();
    setLoading(true);
    setError(null);
    setWeather(null);

    try {
      // 1. Haetaan kaupungin koordinaatit (Geocoding API)
      const geoResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          trimmedCity
        )}&count=1&language=fi&format=json`
      );
      if (!geoResponse.ok) {
        throw new Error('Sijainnin hakeminen epäonnistui.');
      }
      const geoData = await geoResponse.json();

      if (!geoData.results || geoData.results.length === 0) {
        setError(`Kaupunkia "${trimmedCity}" ei löytynyt.`);
        setLoading(false);
        return;
      }

      const location: GeoResult = geoData.results[0];

      // 2. Haetaan säätiedot koordinaattien perusteella (Weather API)
      const weatherResponse = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current_weather=true`
      );
      if (!weatherResponse.ok) {
        throw new Error('Säätietojen hakeminen epäonnistui.');
      }
      const weatherJson = await weatherResponse.json();

      setWeather({
        city: location.name,
        country: location.country,
        temperature: weatherJson.current_weather.temperature,
        windspeed: weatherJson.current_weather.windspeed,
        weathercode: weatherJson.current_weather.weathercode,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tuntematon virhe.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Sääsovellus</Text>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.input}
          placeholder="Kirjoita kaupunki (esim. Oulu)"
          value={cityInput}
          onChangeText={setCityInput}
          onSubmitEditing={fetchWeather}
        />
        <TouchableOpacity style={styles.button} onPress={fetchWeather}>
          <Text style={styles.buttonText}>Hae</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />}

      {error && <Text style={styles.errorText}>{error}</Text>}

      {weather && !loading && (
        <View style={styles.card}>
          <Text style={styles.cityText}>
            {weather.city}, {weather.country}
          </Text>
          <Text style={styles.tempText}>{weather.temperature} °C</Text>
          <Text style={styles.descText}>
            {getWeatherDescription(weather.weathercode)}
          </Text>
          <Text style={styles.windText}>Tuuli: {weather.windspeed} km/h</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A202C',
    marginBottom: 24,
  },
  searchContainer: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 400,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#CBD5E0',
    marginRight: 10,
  },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loader: {
    marginTop: 20,
  },
  errorText: {
    color: '#E53E3E',
    fontSize: 16,
    marginTop: 10,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    maxWidth: 400,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 10,
  },
  cityText: {
    fontSize: 22,
    fontWeight: '600',
    color: '#2D3748',
  },
  tempText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
    marginVertical: 10,
  },
  descText: {
    fontSize: 18,
    color: '#4A5568',
    marginBottom: 8,
  },
  windText: {
    fontSize: 15,
    color: '#718096',
  },
});