package Slim::Plugin::LyrionGo::Plugin;

use strict;
use base qw(Slim::Plugin::Base);

use MIME::Base64 qw(decode_base64);
use URI::Escape qw(uri_unescape);
use Slim::Web::HTTP;
use Slim::Control::Request;
use Slim::Utils::Prefs;
use Slim::Web::Settings::Server::UserInterface;

my $prefs = preferences('plugin.lyriongo');

our $incoming;
my $version = time();
my $wrapped;

sub getDisplayName { 'PLUGIN_LYRIONGO' }

sub initPlugin {
    my $class = shift;
    $class->SUPER::initPlugin(@_);
    return if $wrapped++;

    my $process = \&Slim::Web::HTTP::processHTTP;
    my $receive = Slim::Web::HTTP::ClientConn->can('get_request');
    my $send = \&Slim::Web::HTTP::addHTTPResponse;
    my $authorise = \&Slim::Web::HTTP::checkAuthorization;
    my $execute = \&Slim::Control::Request::execute;

    my $interface = \&Slim::Web::Settings::Server::UserInterface::handler;

    $prefs->init({ theme => 'black' });
    preferences('server')->set('skin', 'Default');

    no warnings 'redefine';

    *Slim::Web::HTTP::skins = sub {
        return $_[0] ? (Default => 'Modern') : (DEFAULT => 'Default');
    };

    *Slim::Web::Settings::Server::UserInterface::handler = sub {
        my ($self, $client, $params) = @_;
        if ($params->{saveSettings} && defined $params->{lg_theme}) {
            $prefs->set('theme', $params->{lg_theme} eq 'white' ? 'white' : 'black');
        }
        goto &$interface;
    };

    *Slim::Web::HTTP::processHTTP = sub {
        local $incoming;
        return $process->(@_);
    };

    *Slim::Web::HTTP::ClientConn::get_request = sub {
        my $client = shift;
        my $request = $receive->($client, @_) || return;
        $incoming = $request;
        if (!trusted($request) && forbidden($request)) {
            $client->force_last_request;
            $client->send_error(403);
            return;
        }
        return $request;
    };

    *Slim::Web::HTTP::addHTTPResponse = sub {
        my ($httpClient, $response, $body) = @_;
        if (($response->content_type || '') =~ m{^text/html}) {
            $response->header('X-Frame-Options' => 'SAMEORIGIN');
            $response->header('X-Content-Type-Options' => 'nosniff');
            $response->header('Cache-Control' => 'no-store');
            $response->remove_header('Expires', 'Last-Modified', 'ETag');
            if (ref $body && defined $$body) {
                my $page = $$body;
                my $white = ($prefs->get('theme') || '') eq 'white';
                my ($scheme, $back, $theme) = $white ? ('light', '#fff', 'white') : ('dark', '#000', 'black');
                $page =~ s{<html\b}{<html data-lg-theme="$theme"}i;
                $page =~ s{<head>}{<head><meta name="color-scheme" content="$scheme"><style>html,body{background:$back}</style>}i;
                if ($page =~ s{</head>}{<script src="/plugins/LyrionGo/web.js?v=$version"></script></head>}i) {
                    use bytes;
                    splice(@_, 2, 1, \$page);
                    $response->content_length(length($page));
                }
            }
        }
        goto &$send;
    };

    *Slim::Web::HTTP::checkAuthorization = sub {
        my ($user, $password) = @_;
        my $token = $ENV{LYRIONGO_TOKEN};
        return 1 if $token && $user eq 'lyriongo' && $password eq $token;
        goto &$authorise;
    };

    *Slim::Control::Request::execute = sub {
        my ($request) = @_;
        if ($incoming && !trusted($incoming) && administrative($request)) {
            $request->setStatusBadDispatch();
            $request->executeDone();
            return;
        }
        goto &$execute;
    };
}

sub trusted {
    my ($request) = @_;
    my $token = $ENV{LYRIONGO_TOKEN} || return 1;

    my $cookie = $request->header('Cookie') || '';
    return 1 if $cookie =~ /(?:^|;\s*)lyriongo=\Q$token\E(?:;|$)/;

    my $login = $request->header('Authorization') || '';
    return $login =~ /^Basic\s+(\S+)/ && decode_base64($1) eq "lyriongo:$token";
}

sub forbidden {
    my ($request) = @_;
    my $host = lc($request->header('Host') || '');
    my $origin = lc($request->header('Origin') || '');
    my $path = uri_unescape($request->uri->path);

    (my $name = $host) =~ s/:\d+$//;
    return 1 unless $name eq ''
        || $name =~ /^\d{1,3}(?:\.\d{1,3}){3}$/
        || $name =~ /^\[[0-9a-f:.%]+\]$/
        || $name !~ /\./
        || $name =~ /\.(?:local|lan|home\.arpa)$/;

    return 1 if $origin ne '' && $origin ne "http://$host";
    return 1 if $path =~ /settings/i || $path =~ m{\.log\b|(?:^|/)log\.(?:txt|html)$}i;

    my $method = $request->method;
    return 0 if $method eq 'GET' || $method eq 'HEAD' || $method eq 'OPTIONS';
    return $path !~ m{^/(?:jsonrpc\.js$|cometd|plugins/UPnP/)};
}

sub administrative {
    my ($request) = @_;
    return 1 if $request->isCommand([['pref', 'playerpref', 'stopserver', 'restartserver', 'shutdown', 'rescan', 'abortscan', 'wipecache', 'debug', 'logging', 'connect', 'disconnect']]);
    return 1 if $request->isCommand([['client'], ['forget']]);
    return 1 if $request->isCommand([['playlists'], ['delete', 'rename', 'edit']]);
    return 1 if $request->isQuery([['readdirectory']]);
    return $request->isQuery([['pref']]) && ($request->getParam('_prefname') || '') =~ /password|username/i;
}

1;
