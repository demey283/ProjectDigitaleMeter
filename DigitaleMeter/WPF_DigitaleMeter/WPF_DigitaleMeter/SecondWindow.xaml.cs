using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;

namespace WPF_DigitaleMeter
{
    public partial class SecondWindow : Window
    {
        private string huidigePeriode = "dag";
        private string huidigGrafiek = "vermogen";
        private List<JsonElement> data = new();
        //één http client die overal gebruikt kan worden
        private static readonly HttpClient http = new HttpClient();

        // Voor hover tooltip
        private List<(double x, double y, double waarde, string tijd, string serie)> grafiekPunten = new();
        private Border tooltip;
        private TextBlock tooltipTekst;
        private Line hoverLijn;

        public SecondWindow()
        {
            InitializeComponent();
            MaakTooltip();
            MarkeerKnop(btn24u, btnVermogen);
            _ = LaadData();
        }

        private void MaakTooltip()
        {
            tooltipTekst = new TextBlock
            {
                FontSize = 12,
                FontFamily = new FontFamily("Consolas"),
                Foreground = new SolidColorBrush(Color.FromRgb(26, 26, 46)),
                Padding = new Thickness(10, 8, 10, 8),
                LineHeight = 18
            };

            tooltip = new Border
            {
                Background = new SolidColorBrush(Colors.White),
                BorderBrush = new SolidColorBrush(Color.FromRgb(232, 230, 240)),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(8),
                Child = tooltipTekst,
                Visibility = Visibility.Hidden,
                IsHitTestVisible = false
            };

            hoverLijn = new Line
            {
                Stroke = new SolidColorBrush(Color.FromArgb(80, 124, 106, 247)),
                StrokeThickness = 1,
                StrokeDashArray = new DoubleCollection { 4, 2 },
                Visibility = Visibility.Hidden,
                IsHitTestVisible = false
            };

            grafiekCanvas.Children.Add(hoverLijn);
            grafiekCanvas.Children.Add(tooltip);

            grafiekCanvas.MouseMove += GrafiekCanvas_MouseMove;
            grafiekCanvas.MouseLeave += GrafiekCanvas_MouseLeave;
        }

        private void GrafiekCanvas_MouseMove(object sender, MouseEventArgs e)
        {
            if (grafiekPunten.Count == 0) return;
            //mouse event voor de positie te weten op grafiekCanvas
            var pos = e.GetPosition(grafiekCanvas);
            double padding = 40;
            double h = grafiekCanvas.ActualHeight;

            // Vind de dichtstbijzijnde X positie door eerst alles aan te roepen
            var uniekePunten = grafiekPunten
                .GroupBy(p => p.tijd)
                .Select(g => g.First())
                .ToList();
            //sorteert 
            //Eerst berekent hij de afstand met pos.X daarna sorteert hij dit
            // en dan de kleinste ( eerste waarde)
            var dichtst = uniekePunten
                .OrderBy(p => Math.Abs(p.x - pos.X))
                .FirstOrDefault();

            if (dichtst == default) return;

            // Haal ALLE series op voor dat tijdstip dus Injectie en verbruik
            var zelfdeX = grafiekPunten
                .Where(p => p.tijd == dichtst.tijd)
                .ToList();

            // Tooltip tekst
            string tekst = $"🕐 {dichtst.tijd}\n" +
                           string.Join("\n", zelfdeX.Select(p => $"{p.serie}: {p.waarde:F3}"));
            tooltipTekst.Text = tekst;

            // Positie tooltip dit een beetje opgeschoven
            double tx = dichtst.x + 12;
            double ty = pos.Y - 40;
            if (tx + 160 > grafiekCanvas.ActualWidth) tx = dichtst.x - 170;
            if (ty < 0) ty = 0;

            Canvas.SetLeft(tooltip, tx);
            Canvas.SetTop(tooltip, ty);
            tooltip.Visibility = Visibility.Visible;

            // Hover lijn
            hoverLijn.X1 = dichtst.x;
            hoverLijn.Y1 = padding;
            hoverLijn.X2 = dichtst.x;
            hoverLijn.Y2 = h - padding;
            hoverLijn.Visibility = Visibility.Visible;

            Canvas.SetZIndex(hoverLijn, 98);
            Canvas.SetZIndex(tooltip, 99);
        }
        private void GrafiekCanvas_MouseLeave(object sender, MouseEventArgs e)
        {
            tooltip.Visibility = Visibility.Hidden;
            hoverLijn.Visibility = Visibility.Hidden;
        }

        private async Task LaadData()
        {
            try
            {
                string url = $"https://meter.d-milk.be/api/geschiedenis/?periode={huidigePeriode}";
                string json = await http.GetStringAsync(url);
                var doc = JsonDocument.Parse(json);
                data = doc.RootElement.EnumerateArray().ToList();

                Dispatcher.Invoke(() =>
                {
                    TekengGrafiek();
                    ToonSamenvatting();
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine("Fout: " + ex.Message);
            }
        }

        private void TekengGrafiek()
        {
            // Verwijder alles behalve tooltip en hoverlijn
            var teVerwijderen = grafiekCanvas.Children
                .OfType<UIElement>()
                .Where(c => c != tooltip && c != hoverLijn)
                .ToList();
            foreach (var c in teVerwijderen)
                grafiekCanvas.Children.Remove(c);

            grafiekPunten.Clear();

            if (data.Count < 2) return;

            double w = grafiekCanvas.ActualWidth;
            double h = grafiekCanvas.ActualHeight;
            if (w == 0 || h == 0) return;

            double padding = 40;
            double chartW = w - padding * 2;
            double chartH = h - padding * 2;

            var series = huidigGrafiek == "vermogen"
                ? new[] {
                    ("vermogen_actueel", "Verbruik", Color.FromRgb(239, 68, 68)),
                    ("injectie_actueel", "Injectie", Color.FromRgb(34, 197, 94)),
                  }
                : new[] {
                    ("verbruik_dag",   "Verbruik dag",   Color.FromRgb(239, 68, 68)),
                    ("verbruik_nacht", "Verbruik nacht", Color.FromRgb(251, 146, 60)),
                    ("injectie_dag",   "Injectie dag",   Color.FromRgb(34, 197, 94)),
                    ("injectie_nacht", "Injectie nacht", Color.FromRgb(52, 211, 153)),
                  };

            // Grid lijnen
            for (int i = 0; i <= 4; i++)
            {
                double y = padding + chartH * i / 4;
                grafiekCanvas.Children.Add(new Line
                {
                    X1 = padding,
                    Y1 = y,
                    X2 = w - padding,
                    Y2 = y,
                    Stroke = new SolidColorBrush(Color.FromRgb(240, 238, 254)),
                    StrokeThickness = 1
                });
            }

            // X-as labels
            VoegLabel(FormatTs(data.First().TryGetProperty("timestamp", out var t1) ? t1.GetString() : ""), padding, h - 22, Colors.Gray);
            VoegLabel(FormatTs(data.Last().TryGetProperty("timestamp", out var t2) ? t2.GetString() : ""), w - padding - 80, h - 22, Colors.Gray);

            // Legenda en lijnen
            int legendaIdx = 0;
            foreach (var (key, naam, kleur) in series)
            {
                var waarden = data.Select(d => d.TryGetProperty(key, out var v) ? v.GetDouble() : 0).ToList();
                var tijden = data.Select(d => d.TryGetProperty("timestamp", out var t) ? t.GetString() : "").ToList();

                double min = waarden.Min();
                double max = waarden.Max();
                if (max == min) max = min + 1;

                var poly = new Polyline
                {
                    Stroke = new SolidColorBrush(kleur),
                    StrokeThickness = 2,
                    StrokeLineJoin = PenLineJoin.Round
                };

                for (int i = 0; i < waarden.Count; i++)
                {
                    double x = padding + chartW * i / (waarden.Count - 1);
                    double y = padding + chartH * (1 - (waarden[i] - min) / (max - min));
                    poly.Points.Add(new System.Windows.Point(x, y));
                    grafiekPunten.Add((x, y, waarden[i], FormatTs(tijden[i]), naam));
                }

                grafiekCanvas.Children.Add(poly);

                // Legenda
                double legX = padding + legendaIdx * 140;
                grafiekCanvas.Children.Add(new Ellipse
                {
                    Width = 8,
                    Height = 8,
                    Fill = new SolidColorBrush(kleur)
                });
                Canvas.SetLeft(grafiekCanvas.Children[^1], legX);
                Canvas.SetTop(grafiekCanvas.Children[^1], 10);
                VoegLabel(naam, legX + 14, 5, kleur);
                legendaIdx++;
            }

            // Tooltip en hoverlijn opnieuw naar voren
            Canvas.SetZIndex(hoverLijn, 98);
            Canvas.SetZIndex(tooltip, 99);
        }

        private void VoegLabel(string tekst, double x, double y, Color kleur)
        {
            var tb = new TextBlock
            {
                Text = tekst,
                FontSize = 11,
                Foreground = new SolidColorBrush(kleur),
                FontFamily = new FontFamily("Consolas")
            };
            Canvas.SetLeft(tb, x);
            Canvas.SetTop(tb, y);
            grafiekCanvas.Children.Add(tb);
        }

        private string FormatTs(string ts)
        {
            if (string.IsNullOrEmpty(ts)) return "";
            try { return DateTime.Parse(ts).ToString("dd/MM HH:mm"); }
            catch { return ts; }
        }

        private void ToonSamenvatting()
        {
            if (data.Count < 2) return;
            var eerste = data.First();
            var laatste = data.Last();

            double Diff(string key) =>
                (laatste.TryGetProperty(key, out var l) ? l.GetDouble() : 0) -
                (eerste.TryGetProperty(key, out var e) ? e.GetDouble() : 0);

            sumVerbruikDag.Text = $"{Diff("verbruik_dag"):F3} kWh";
            sumVerbruikNacht.Text = $"{Diff("verbruik_nacht"):F3} kWh";
            sumInjectieDag.Text = $"{Diff("injectie_dag"):F3} kWh";
            sumInjectieNacht.Text = $"{Diff("injectie_nacht"):F3} kWh";
        }

        private void MarkeerKnop(Button periodeKnop, Button grafiekKnop)
        {
            foreach (var b in new[] { btn24u, btn7d, btn30d })
            {
                b.Background = new SolidColorBrush(Colors.White);
                b.Foreground = new SolidColorBrush(Color.FromRgb(136, 136, 136));
            }
            foreach (var b in new[] { btnVermogen})
            {
                b.Background = new SolidColorBrush(Colors.White);
                b.Foreground = new SolidColorBrush(Color.FromRgb(136, 136, 136));
            }
            if (periodeKnop != null) { periodeKnop.Background = new SolidColorBrush(Color.FromRgb(124, 106, 247)); periodeKnop.Foreground = new SolidColorBrush(Colors.White); }
            if (grafiekKnop != null) { grafiekKnop.Background = new SolidColorBrush(Color.FromRgb(124, 106, 247)); grafiekKnop.Foreground = new SolidColorBrush(Colors.White); }
        }

        private void PeriodeClick(object sender, RoutedEventArgs e)
        {
            var btn = (Button)sender;
            huidigePeriode = btn.Tag.ToString();
            var grafiekKnop = huidigGrafiek == "vermogen" ? btnVermogen : btnTotalen;
            MarkeerKnop(btn, grafiekKnop);
            _ = LaadData();
        }

        private void GrafiekClick(object sender, RoutedEventArgs e)
        {
            var btn = (Button)sender;
            huidigGrafiek = btn.Tag.ToString();
            var periodeKnop = huidigePeriode == "dag" ? btn24u : huidigePeriode == "week" ? btn7d : btn30d;
            MarkeerKnop(periodeKnop, btn);
            TekengGrafiek();
        }

        private void Canvas_SizeChanged(object sender, SizeChangedEventArgs e)
        {
            TekengGrafiek();
        }

        private void BtnTerug_Click(object sender, RoutedEventArgs e)
        {
            new MainWindow().Show();
            this.Close();
        }
    }
}