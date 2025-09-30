import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MapPin, TrendingUp, Globe } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface CountryData {
  country_code: string;
  total_votes: number;
  unique_voters: number;
  percentage: number;
}

export const GeographicalAnalytics = () => {
  const [topCountries, setTopCountries] = useState<CountryData[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalVotes, setTotalVotes] = useState(0);

  useEffect(() => {
    fetchGeographicalData();
  }, []);

  const fetchGeographicalData = async () => {
    try {
      setLoading(true);

      // Get total votes for percentage calculation
      const { count: totalCount } = await supabase
        .from('votes')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      setTotalVotes(totalCount || 0);

      // Get votes by country
      const { data: votesData } = await supabase
        .from('votes')
        .select('country_code, user_id, device_id')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .not('country_code', 'is', null);

      if (votesData) {
        // Aggregate by country
        const countryMap = votesData.reduce((acc: any, vote) => {
          const country = vote.country_code;
          if (!acc[country]) {
            acc[country] = { votes: 0, voters: new Set() };
          }
          acc[country].votes++;
          const voterId = vote.user_id || vote.device_id;
          if (voterId) {
            acc[country].voters.add(voterId);
          }
          return acc;
        }, {});

        // Convert to array and calculate percentages
        const countries: CountryData[] = Object.keys(countryMap)
          .map(country_code => ({
            country_code,
            total_votes: countryMap[country_code].votes,
            unique_voters: countryMap[country_code].voters.size,
            percentage: totalCount ? Math.round((countryMap[country_code].votes / totalCount) * 100 * 10) / 10 : 0
          }))
          .sort((a, b) => b.total_votes - a.total_votes)
          .slice(0, 20);

        setTopCountries(countries);
      }
    } catch (error) {
      console.error('Error fetching geographical data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCountryName = (code: string): string => {
    const countries: Record<string, string> = {
      'US': '🇺🇸 Estados Unidos',
      'MX': '🇲🇽 México',
      'CO': '🇨🇴 Colombia',
      'AR': '🇦🇷 Argentina',
      'ES': '🇪🇸 España',
      'BR': '🇧🇷 Brasil',
      'CL': '🇨🇱 Chile',
      'PE': '🇵🇪 Perú',
      'VE': '🇻🇪 Venezuela',
      'EC': '🇪🇨 Ecuador',
      'GB': '🇬🇧 Reino Unido',
      'FR': '🇫🇷 Francia',
      'DE': '🇩🇪 Alemania',
      'IT': '🇮🇹 Italia',
      'CA': '🇨🇦 Canadá',
      'JP': '🇯🇵 Japón',
      'CN': '🇨🇳 China',
      'IN': '🇮🇳 India',
      'AU': '🇦🇺 Australia',
      'RU': '🇷🇺 Rusia'
    };
    return countries[code] || `🌍 ${code}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Analytics Geográficos</h2>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2 mb-2">
              <Globe className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium">Total Votos (30d)</span>
            </div>
            <p className="text-3xl font-bold text-primary">{totalVotes.toLocaleString()}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2 mb-2">
              <MapPin className="w-5 h-5 text-accent" />
              <span className="text-sm font-medium">Países Activos</span>
            </div>
            <p className="text-3xl font-bold text-accent">{topCountries.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2 mb-2">
              <TrendingUp className="w-5 h-5 text-success" />
              <span className="text-sm font-medium">País Principal</span>
            </div>
            <p className="text-xl font-bold text-success">
              {topCountries.length > 0 ? getCountryName(topCountries[0].country_code) : '-'}
            </p>
            {topCountries.length > 0 && (
              <p className="text-sm text-muted-foreground mt-1">
                {topCountries[0].percentage}% de votos
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Countries Table */}
      <Card>
        <CardHeader>
          <CardTitle>Top 20 Países por Votos</CardTitle>
          <CardDescription>Últimos 30 días - Distribución geográfica</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Cargando datos geográficos...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>País</TableHead>
                    <TableHead>Total Votos</TableHead>
                    <TableHead>Votantes Únicos</TableHead>
                    <TableHead>% del Total</TableHead>
                    <TableHead>Indicador</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topCountries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No hay datos geográficos disponibles
                      </TableCell>
                    </TableRow>
                  ) : (
                    topCountries.map((country, index) => (
                      <TableRow key={country.country_code}>
                        <TableCell className="font-medium">{index + 1}</TableCell>
                        <TableCell className="font-medium">
                          {getCountryName(country.country_code)}
                        </TableCell>
                        <TableCell>{country.total_votes.toLocaleString()}</TableCell>
                        <TableCell>{country.unique_voters.toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge variant={index === 0 ? 'default' : 'secondary'}>
                            {country.percentage}%
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div
                              className="bg-primary h-2 rounded-full transition-all"
                              style={{ width: `${Math.min(country.percentage * 5, 100)}%` }}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Regional Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Insights Regionales</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topCountries.length > 0 && (
              <>
                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center">
                    <TrendingUp className="w-4 h-4 mr-2 text-success" />
                    Concentración Geográfica
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Los top 5 países representan {' '}
                    <span className="font-bold text-primary">
                      {topCountries.slice(0, 5).reduce((sum, c) => sum + c.percentage, 0).toFixed(1)}%
                    </span>
                    {' '} del total de votos.
                  </p>
                </div>

                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center">
                    <MapPin className="w-4 h-4 mr-2 text-accent" />
                    Diversidad Global
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    La plataforma tiene presencia activa en {' '}
                    <span className="font-bold text-primary">{topCountries.length}</span>
                    {' '} países diferentes en los últimos 30 días.
                  </p>
                </div>

                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center">
                    <Globe className="w-4 h-4 mr-2 text-success" />
                    Engagement por País
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Promedio de votos por votante único: {' '}
                    <span className="font-bold text-primary">
                      {topCountries.length > 0 
                        ? (topCountries.reduce((sum, c) => sum + c.total_votes, 0) / 
                           topCountries.reduce((sum, c) => sum + c.unique_voters, 0)).toFixed(1)
                        : 0}
                    </span>
                    {' '} votos/votante
                  </p>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
