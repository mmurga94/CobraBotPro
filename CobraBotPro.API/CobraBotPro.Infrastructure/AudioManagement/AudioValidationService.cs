using CobraBotPro.Application.AgentServices;

namespace CobraBotPro.Infrastructure.AudioManagement;

internal class AudioValidationService : IAudioValidationService
{
    public async Task<AudioValidationResult> ValidateAudioDuration(Stream audioStream, string fileName, TimeSpan maxDuration)
    {
        try
        {
            // TagLib requiere un stream que soporte seek
            if (!audioStream.CanSeek)
            {
                // Copiar a un MemoryStream si el stream no soporta seek
                var memoryStream = new MemoryStream();
                await audioStream.CopyToAsync(memoryStream);
                memoryStream.Position = 0;
                audioStream = memoryStream;
            }

            // Guardar posición original para restaurarla después
            long originalPosition = audioStream.Position;

            try
            {
                // Crear abstracción de archivo para TagLib
                var fileAbstraction = new StreamFileAbstraction(fileName, audioStream);

                // Leer metadatos del audio
                using var file = TagLib.File.Create(fileAbstraction);
                TimeSpan duration = file.Properties.Duration;

                // Restaurar posición del stream
                audioStream.Position = originalPosition;

                if (duration > maxDuration)
                {
                    return new AudioValidationResult(
                        IsValid: false,
                        Duration: duration,
                        ErrorMessage: $"El audio excede el límite de {maxDuration.TotalSeconds} segundos. Duración actual: {duration.TotalSeconds:F1} segundos"
                    );
                }

                return new AudioValidationResult(
                    IsValid: true,
                    Duration: duration
                );
            }
            catch (Exception ex)
            {
                return new AudioValidationResult(
                    IsValid: false,
                    Duration: TimeSpan.Zero,
                    ErrorMessage: $"No se pudo validar el archivo de audio: {ex.Message}"
                );
            }
        }
        catch (Exception ex)
        {
            return new AudioValidationResult(
                IsValid: false,
                Duration: TimeSpan.Zero,
                ErrorMessage: $"Error al procesar el archivo: {ex.Message}"
            );
        }
    }

    // Clase helper para permitir que TagLib lea desde un Stream
    private class StreamFileAbstraction : TagLib.File.IFileAbstraction
    {
        private readonly Stream stream;

        public StreamFileAbstraction(string name, Stream stream)
        {
            Name = name;
            this.stream = stream;
        }

        public string Name { get; }

        public Stream ReadStream => stream;

        public Stream WriteStream => stream;

        public void CloseStream(Stream stream)
        {
            // No cerramos el stream aquí porque lo necesitamos después
        }
    }
}
