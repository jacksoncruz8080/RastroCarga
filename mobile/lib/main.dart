
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:provider/provider.dart';
import 'package:google_fonts/google_fonts.dart';

void main() {
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => TrackingProvider()),
      ],
      child: const RastroCargaApp(),
    ),
  );
}

class RastroCargaApp extends StatelessWidget {
  const RastroCargaApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'RastroCarga Motorista',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.blue),
        textTheme: GoogleFonts.interTextTheme(),
        useMaterial3: true,
      ),
      home: const LoginScreen(),
    );
  }
}

class TrackingProvider extends ChangeNotifier {
  bool _isTracking = false;
  bool get isTracking => _isTracking;
  
  List<Map<String, dynamic>> _offlineQueue = [];
  int get queueSize => _offlineQueue.length;

  void toggleTracking() async {
    _isTracking = !_isTracking;
    if (_isTracking) {
      _startTracking();
    }
    notifyListeners();
  }

  void _startTracking() async {
    // Check permissions
    LocationPermission permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }

    Geolocator.getPositionStream(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 10,
      ),
    ).listen((Position position) {
      if (!_isTracking) return;
      
      final ping = {
        'lat': position.latitude,
        'lng': position.longitude,
        'speed': position.speed,
        'timestamp': DateTime.now().toIso8601String(),
      };

      _sendOrQueue(ping);
    });
  }

  void _sendOrQueue(Map<String, dynamic> ping) {
    // Mock check for connectivity
    bool isOnline = true; 
    if (isOnline) {
      debugPrint("Sending ping: $ping");
    } else {
      _offlineQueue.add(ping);
      notifyListeners();
    }
  }
}

class LoginScreen extends StatelessWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Padding(
        padding: const EdgeInsets.all(32.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.local_shipping, size: 80, color: Colors.blue),
            const SizedBox(height: 24),
            const Text("RastroCarga Pro", style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold)),
            const Text("Módulo Motorista", style: TextStyle(color: Colors.grey)),
            const SizedBox(height: 48),
            const TextField(decoration: InputDecoration(labelText: "E-mail", border: OutlineInputBorder())),
            const SizedBox(height: 16),
            const TextField(obscureText: true, decoration: InputDecoration(labelText: "Senha", border: OutlineInputBorder())),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton(
                onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const DriverDashboard())),
                child: const Text("Entrar"),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class DriverDashboard extends StatelessWidget {
  const DriverDashboard({super.key});

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<TrackingProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text("Minha Rota")),
      body: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(24),
            color: provider.isTracking ? Colors.green.shade50 : Colors.slate.shade50,
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(provider.isTracking ? "COMPARTILHANDO GPS" : "RASTREAMENTO INATIVO", 
                        style: TextStyle(fontWeight: FontWeight.bold, color: provider.isTracking ? Colors.green : Colors.slate)),
                      Text("Fila offline: ${provider.queueSize} pings"),
                    ],
                  ),
                ),
                Switch(value: provider.isTracking, onChanged: (_) => provider.toggleTracking()),
              ],
            ),
          ),
          const Expanded(
            child: Center(child: Text("Mapa aqui (flutter_map)")),
          ),
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: ElevatedButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.check_circle),
              label: const Text("FINALIZAR ENTREGA (POD)"),
              style: ElevatedButton.styleFrom(minimumSize: const Size(double.infinity, 50)),
            ),
          )
        ],
      ),
    );
  }
}
