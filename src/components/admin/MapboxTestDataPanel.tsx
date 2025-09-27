import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface TestDataResult {
  success: boolean;
  message: string;
  votesCreated?: number;
}

export const MapboxTestDataPanel: React.FC = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastResult, setLastResult] = useState<TestDataResult | null>(null);

  // Sample locations around the world
  const sampleLocations = [
    { name: "New York", lat: 40.7128, lng: -74.0060, country: "US", city: "New York" },
    { name: "London", lat: 51.5074, lng: -0.1278, country: "GB", city: "London" },
    { name: "Tokyo", lat: 35.6762, lng: 139.6503, country: "JP", city: "Tokyo" },
    { name: "Sydney", lat: -33.8688, lng: 151.2093, country: "AU", city: "Sydney" },
    { name: "São Paulo", lat: -23.5505, lng: -46.6333, country: "BR", city: "São Paulo" },
    { name: "Mumbai", lat: 19.0760, lng: 72.8777, country: "IN", city: "Mumbai" },
    { name: "Cairo", lat: 30.0444, lng: 31.2357, country: "EG", city: "Cairo" },
    { name: "Berlin", lat: 52.5200, lng: 13.4050, country: "DE", city: "Berlin" },
    { name: "Mexico City", lat: 19.4326, lng: -99.1332, country: "MX", city: "Mexico City" },
    { name: "Bangkok", lat: 13.7563, lng: 100.5018, country: "TH", city: "Bangkok" },
    { name: "Cape Town", lat: -33.9249, lng: 18.4241, country: "ZA", city: "Cape Town" },
    { name: "Moscow", lat: 55.7558, lng: 37.6173, country: "RU", city: "Moscow" }
  ];

  const generateTestData = async () => {
    setIsGenerating(true);
    
    try {
      // First, get the current global poll
      const { data: globalPoll, error: pollError } = await supabase
        .from('polls')
        .select('id, options:poll_options(id)')
        .eq('is_global', true)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (pollError) {
        throw new Error(`Error finding global poll: ${pollError.message}`);
      }

      if (!globalPoll) {
        throw new Error('No active global poll found. Create a global poll first.');
      }

      const pollOptions = globalPoll.options;
      if (!pollOptions || pollOptions.length === 0) {
        throw new Error('Global poll has no options.');
      }

      console.log('Creating test votes for poll:', globalPoll.id);
      
      let votesCreated = 0;
      const errors = [];

      // Create 2-4 votes per location with random option selection
      for (const location of sampleLocations) {
        const numVotes = 2 + Math.floor(Math.random() * 3); // 2-4 votes per location
        
        for (let i = 0; i < numVotes; i++) {
          try {
            const randomOption = pollOptions[Math.floor(Math.random() * pollOptions.length)];
            
            // Generate a unique device ID for each vote
            const deviceId = `test-device-${location.country.toLowerCase()}-${Date.now()}-${i}`;
            
            const { error: voteError } = await supabase
              .from('votes')
              .insert({
                poll_id: globalPoll.id,
                option_id: randomOption.id,
                device_id: deviceId,
                latitude: location.lat + (Math.random() - 0.5) * 0.1, // Add small random variation
                longitude: location.lng + (Math.random() - 0.5) * 0.1,
                country_code: location.country,
                city: location.city,
                ip_address: `192.168.1.${Math.floor(Math.random() * 255)}` // Fake IP
              });

            if (voteError) {
              errors.push(`${location.name}: ${voteError.message}`);
            } else {
              votesCreated++;
            }
            
            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 50));
          } catch (err) {
            errors.push(`${location.name}: ${err instanceof Error ? err.message : 'Unknown error'}`);
          }
        }
      }

      if (errors.length > 0) {
        console.warn('Some votes failed to create:', errors);
      }

      const result: TestDataResult = {
        success: votesCreated > 0,
        message: votesCreated > 0 
          ? `Successfully created ${votesCreated} test votes across ${sampleLocations.length} locations` 
          : 'No votes were created',
        votesCreated
      };

      setLastResult(result);
      
      if (result.success) {
        toast.success(`Created ${votesCreated} test votes for the map!`);
      } else {
        toast.error('Failed to create test votes');
      }

    } catch (error) {
      const result: TestDataResult = {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      };
      
      setLastResult(result);
      toast.error(result.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const clearTestData = async () => {
    setIsGenerating(true);
    
    try {
      const { error } = await supabase
        .from('votes')
        .delete()
        .like('device_id', 'test-device-%');

      if (error) {
        throw new Error(`Error clearing test data: ${error.message}`);
      }

      const result: TestDataResult = {
        success: true,
        message: 'Test data cleared successfully'
      };

      setLastResult(result);
      toast.success('Test data cleared from the database');
      
    } catch (error) {
      const result: TestDataResult = {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      };
      
      setLastResult(result);
      toast.error(result.message);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Test Data Generator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-muted-foreground">
          Generate test votes with locations around the world to see how the map looks with data.
          This will create sample votes from major cities worldwide.
        </div>

        <div className="flex gap-2">
          <Button
            onClick={generateTestData}
            disabled={isGenerating}
            className="flex-1"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <MapPin className="h-4 w-4 mr-2" />
                Generate Test Votes
              </>
            )}
          </Button>

          <Button
            onClick={clearTestData}
            disabled={isGenerating}
            variant="outline"
          >
            Clear Test Data
          </Button>
        </div>

        {lastResult && (
          <div className="p-3 rounded-lg border">
            <div className="flex items-center gap-2 mb-2">
              {lastResult.success ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-500" />
              )}
              <Badge variant={lastResult.success ? "default" : "destructive"}>
                {lastResult.success ? "Success" : "Error"}
              </Badge>
            </div>
            <p className="text-sm">{lastResult.message}</p>
            {lastResult.votesCreated && (
              <p className="text-xs text-muted-foreground mt-1">
                Votes distributed across {sampleLocations.length} major cities worldwide
              </p>
            )}
          </div>
        )}

        <div className="text-xs text-muted-foreground p-3 bg-muted/50 rounded-lg">
          <strong>Note:</strong> Test votes are created with device IDs starting with "test-device-" 
          so they can be easily identified and removed. They will appear on the map just like real votes.
        </div>
      </CardContent>
    </Card>
  );
};