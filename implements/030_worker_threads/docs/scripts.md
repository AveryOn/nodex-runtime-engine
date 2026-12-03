# Примеры скриптов

### Примеры скриптов для воспроизведения экспериментов

### Health:

- Проверка отклика сервера:

```bash
curl http://localhost:3000/health

```

### Метрики:

- Получить метрики работающего приложения в JSON формате:

```bash
curl -s http://localhost:3000/metrics | jq
```

- Сброс метрик за время работы приложения:

```bash
curl -s http://localhost:3000/metrics > /dev/null
```

### Аналитика:

- Запуск аггрегации аналитики и вывод итогового отчета её выполнения:

```bash
curl -s http://localhost:3000/analytics | jq 'del(.report)'
```
