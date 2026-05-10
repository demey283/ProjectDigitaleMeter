using System;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Media;

namespace WPF_DigitaleMeter
{
    public partial class MainWindow : Window
    {
        private ClientWebSocket ws;

        public MainWindow()
        {
            InitializeComponent();
            StartWebSocket();
        }

        private async void StartWebSocket()
        {
            while (true)
            {
                try
                {
                    //maakt een ws client aan
                    ws = new ClientWebSocket();
                    // adres Websocket
                    Uri serverUri = new Uri("wss://meter.d-milk.be/ws/p1/");
                    //maakt connectie
                    await ws.ConnectAsync(serverUri, CancellationToken.None);
                    //als dit lukt verander statustext naar verbonden
                    Dispatcher.Invoke(() =>
                    {
                        statusDot.Fill = new SolidColorBrush((Color)ColorConverter.ConvertFromString("#22C55E"));
                        statusText.Text = "Verbonden";
                    });

                    await ReceiveMessages();
                }
                catch (Exception ex)
                {
                    Console.WriteLine("Fout: " + ex.Message);
                }
                //lukt dit niet, verander status naar verbroken en probeer opnieuw na 5 seconden
                Dispatcher.Invoke(() =>
                {
                    statusDot.Fill = new SolidColorBrush((Color)ColorConverter.ConvertFromString("#EF4444"));
                    statusText.Text = "Verbroken — herverbinden...";
                });

                await Task.Delay(5000);
            }
        }

        private async Task ReceiveMessages()
        {
            byte[] buffer = new byte[1024 * 64];
            while (ws.State == WebSocketState.Open)
            {
                try
                {
                    //slaat de ontvangen bytes op in buffer
                    var result = await ws.ReceiveAsync(new ArraySegment<byte>(buffer), CancellationToken.None);
                    if (result.MessageType == WebSocketMessageType.Close) break;
                    //zet deze bytes om naar text
                    string msg = Encoding.UTF8.GetString(buffer, 0, result.Count);
                    // zet de text om naar json
                    var json = JsonDocument.Parse(msg).RootElement;
                    // zoekt aan de hand van tekst naar de value
                    double vermogenActueel = json.TryGetProperty("vermogen_actueel", out var v1) ? v1.GetDouble() : 0;
                    double injectieActueel = json.TryGetProperty("injectie_actueel", out var v2) ? v2.GetDouble() : 0;
                    double verbruikDag = json.TryGetProperty("verbruik_dag", out var v3) ? v3.GetDouble() : 0;
                    double verbruikNacht = json.TryGetProperty("verbruik_nacht", out var v4) ? v4.GetDouble() : 0;
                    double injectieDag = json.TryGetProperty("injectie_dag", out var v5) ? v5.GetDouble() : 0;
                    double injectieNacht = json.TryGetProperty("injectie_nacht", out var v6) ? v6.GetDouble() : 0;
                    double spanningL1 = json.TryGetProperty("spanning_l1", out var v8) ? v8.GetDouble() : 0;
                    double stroomL1 = json.TryGetProperty("stroom_l1", out var v9) ? v9.GetDouble() : 0;
                    double spanningL2 = json.TryGetProperty("spanning_l2", out var v10) ? v10.GetDouble() : 0;
                    double stroomL2 = json.TryGetProperty("stroom_l2", out var v11) ? v11.GetDouble() : 0;
                    double spanningL3 = json.TryGetProperty("spanning_l3", out var v12) ? v12.GetDouble() : 0;
                    double stroomL3 = json.TryGetProperty("stroom_l3", out var v13) ? v13.GetDouble() : 0;

                    string timestamp = json.TryGetProperty("timestamp", out var v14) ? v14.GetString() : "-";

                    string tijdFormatted = FormatTimestamp(timestamp);

                    Dispatcher.Invoke(() =>
                    {
                        vermogenBlock.Text = $"{vermogenActueel:F2} kW";
                        injectieBlock.Text = $"{injectieActueel:F2} kW";
                        verbruikDagBlock.Text = $"{verbruikDag:F2} kWh";
                        verbruikNachtBlock.Text = $"{verbruikNacht:F2} kWh";
                        injectieDagBlock.Text = $"{injectieDag:F2} kWh";
                        injectieNachtBlock.Text = $"{injectieNacht:F2} kWh";
                        spanningBlock.Text = $"{spanningL1:F0} V";
                        stroomBlock.Text = $"{stroomL1:F2} A";
                        timeBlock.Text = tijdFormatted;
                        spanningL2Block.Text = $"{spanningL2:F0} V";
                        stroomL2Block.Text = $"{stroomL2:F2} A";
                        spanningL3Block.Text = $"{spanningL3:F0} V";
                        stroomL3Block.Text = $"{stroomL3:F2} A";
                    });
                }
                catch (Exception ex)
                {
                    Console.WriteLine("Fout: " + ex.Message);
                    break;
                }
            }
        }

        private string FormatTimestamp(string ts)
        {
            if (string.IsNullOrEmpty(ts))
                return ts;

            try
            {
                //parst het timestamp en formatteert het naar dd/MM/yyyy HH:mm:ss
                DateTime dt = DateTime.Parse(ts);
                return dt.ToString("dd/MM/yyyy HH:mm:ss");
            }
            catch
            {
                return ts;
            }
        }

        private void BtnPage_Click(object sender, RoutedEventArgs e)
        {
            SecondWindow window = new SecondWindow();
            window.Show();
            this.Close();
        }
    }
}